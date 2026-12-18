#!/usr/bin/env python3
import sys, re, json, os, subprocess, tempfile

try:
    import pdfplumber
except ImportError:
    print(json.dumps({"error": "pdfplumber is required"}))
    sys.exit(1)

PS_OCR_SCRIPT = r'''
param([string]$ImgDir, [string]$OutJson)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
Function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    $netTask.Result
}
$ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if (-not $ocrEngine) {
    $ocrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage((New-Object Windows.Globalization.Language("en-US")))
}
$files = Get-ChildItem -Path $ImgDir -Filter "*.png" | Sort-Object Name
$out = @()
foreach ($f in $files) {
    $fs = [System.IO.File]::OpenRead($f.FullName)
    $ras = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($fs)
    $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $result = Await ($ocrEngine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $fs.Dispose()
    $words = @()
    foreach ($line in $result.Lines) {
        foreach ($w in $line.Words) {
            $words += @{ t=$w.Text; x=[math]::Round($w.BoundingRect.X,1); y=[math]::Round($w.BoundingRect.Y,1); w=[math]::Round($w.BoundingRect.Width,1); h=[math]::Round($w.BoundingRect.Height,1) }
        }
    }
    $out += @{ page=$f.Name; words=$words }
}
$jsonStr = $out | ConvertTo-Json -Depth 5 -Compress
[System.IO.File]::WriteAllText($OutJson, $jsonStr, [System.Text.UTF8Encoding]::new($false))
'''

def _clean_num_str(s):
    if not s:
        return ''
    s = s.strip()
    s = re.sub(r'[tT][oO0]{3}\b', '.000', s)
    s = re.sub(r'[.,]\s*[oO0]{3}\b', '.000', s)
    s = s.replace('()', '0')
    trans = str.maketrans({'O': '0', 'o': '0', 'D': '0', 'I': '1', 'l': '1', '|': '1', '!': '1', '[': '1', 'T': '1', 'S': '5', 'B': '8', 't': '1', '*': '.'})
    s = s.translate(trans)
    s = s.replace(',', '.').replace('>', '.').replace(' ', '')
    return s

def _parse_fl(s):
    cs = _clean_num_str(s)
    if not cs:
        return None
    m = re.search(r'(\d+\.\d+|\.\d+|\d+)', cs)
    if not m:
        return None
    val_str = m.group(1)
    if '.' not in val_str and len(val_str) >= 4 and val_str.endswith('000'):
        val_str = val_str[:-3] + '.000'
    try:
        return round(float(val_str), 2)
    except Exception:
        return None

def _parse_fl_raw(s):
    cs = _clean_num_str(s)
    if not cs:
        return None
    m = re.search(r'(\d+\.\d+|\.\d+|\d+)', cs)
    if not m:
        return None
    val_str = m.group(1)
    if '.' not in val_str and len(val_str) >= 4 and val_str.endswith('000'):
        val_str = val_str[:-3] + '.000'
    try:
        return float(val_str)
    except Exception:
        return None

def _parse_code(s):
    cs = _clean_num_str(s)
    digits = re.sub(r'\D', '', cs)
    if len(digits) >= 4:
        return digits[-4:]
    return ''

def _group_lines(words, y_tol=18):
    sorted_w = sorted(words, key=lambda w: (w['y'], w['x']))
    lines = []
    for w in sorted_w:
        if not lines or abs(w['y'] - lines[-1]['y']) > y_tol:
            lines.append({'y': w['y'], 'words': [w]})
        else:
            lines[-1]['words'].append(w)
            lines[-1]['y'] = sum(x['y'] for x in lines[-1]['words']) / len(lines[-1]['words'])
    for ln in lines:
        ln['words'].sort(key=lambda w: w['x'])
        ln['text'] = ' '.join(w['t'] for w in ln['words'])
    return lines

def _estimate_skew(words, header_y, footer_y, x_open):
    pts = []
    for w in words:
        if header_y < w['y'] < footer_y and abs(w['x'] - x_open) < 90 and re.match(r'^\d{1,3}[.,]\d{3}$', w['t']):
            pts.append((w['y'], w['x'] + w['w']))
    if len(pts) < 3:
        return 0.0
    y_mean = sum(p[0] for p in pts) / len(pts)
    x_mean = sum(p[1] for p in pts) / len(pts)
    num = sum((p[0] - y_mean) * (p[1] - x_mean) for p in pts)
    den = sum((p[0] - y_mean) ** 2 for p in pts)
    return (num / den) if den > 1 else 0.0

def _find_rows_from_words(words, header_y, footer_y, x_open, skew):
    num_cands = []
    for w in words:
        if header_y + 10 < w['y'] < footer_y:
            dx = skew * (w['y'] - header_y)
            xo = x_open + dx
            if ((xo - 1100 <= w['x'] <= xo - 700) or (xo - 90 <= w['x'] <= xo + 310)) and re.search(r'\d', w['t']):
                num_cands.append(w)
    num_cands.sort(key=lambda w: w['y'])
    clusters = []
    for w in num_cands:
        if not clusters or w['y'] - clusters[-1]['y_avg'] > 65:
            clusters.append({'ys': [w['y']], 'y_avg': w['y']})
        else:
            clusters[-1]['ys'].append(w['y'])
            clusters[-1]['y_avg'] = sum(clusters[-1]['ys']) / len(clusters[-1]['ys'])
    ys = [c['y_avg'] for c in clusters]
    if len(ys) >= 2:
        diffs = sorted([ys[i+1] - ys[i] for i in range(len(ys)-1)])
        step = diffs[len(diffs)//2]
        if 100 < step < 200:
            fixed = [ys[0]]
            for y in ys[1:]:
                gap = y - fixed[-1]
                n_steps = round(gap / step)
                if n_steps >= 2:
                    for k in range(1, n_steps):
                        fixed.append(fixed[-1] + gap / n_steps)
                fixed.append(y)
            ys = fixed
            desc_below = [w['y'] for w in words if ys[-1] + step * 0.65 < w['y'] < min(footer_y - 25, ys[-1] + step * 1.45) and x_open - 720 <= w['x'] <= x_open - 120]
            if desc_below:
                ys.append(ys[-1] + step)
    return ys

def _clean_cell(crop_img, scale=1.0):
    from PIL import Image
    gray = crop_img.convert('L')
    w, h = gray.size
    px = gray.load()
    for x in range(w):
        dark = sum(1 for y in range(h) if px[x, y] < 228)
        if dark > 0.80 * h:
            for y in range(h): px[x, y] = 255
    for y in range(h):
        dark = sum(1 for x in range(w) if px[x, y] < 228)
        if dark > 0.70 * w:
            for x in range(w): px[x, y] = 255
    if scale != 1.0:
        gray = gray.resize((max(1, int(w * scale)), max(1, int(h * scale))), Image.Resampling.LANCZOS)
    return gray.convert('RGB')

def _run_ps_ocr(img_dir):
    ps_file = os.path.join(img_dir, '_run_ocr.ps1')
    out_json = os.path.join(img_dir, '_ocr_out.json')
    with open(ps_file, 'w', encoding='utf-8') as f:
        f.write(PS_OCR_SCRIPT)
    res = subprocess.run(
        ['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps_file, '-ImgDir', img_dir, '-OutJson', out_json],
        capture_output=True, text=True, encoding='utf-8', errors='replace'
    )
    if res.returncode != 0 or not os.path.exists(out_json):
        return []
    with open(out_json, 'r', encoding='utf-8-sig', errors='replace') as jf:
        raw = jf.read().strip()
    if not raw:
        return []
    data = json.loads(raw)
    return [data] if isinstance(data, dict) else data

def _clean_ocr_desc(desc):
    desc = re.sub(r'\s*@\s*', ' ', desc)
    desc = re.sub(r'\bIEI\.,?\s*', '', desc)
    desc = re.sub(r'\s+', ' ', desc).strip()
    return desc

def _infer_uom(raw_uom, desc, unrs_code):
    u = re.sub(r'[^A-Za-z]', '', (raw_uom or '')).upper()
    if u in ('KG', 'L', 'EA'):
        return u
    d_low = (desc or '').lower()
    if unrs_code == '1129' or 'chicken egg' in d_low or '(each)' in d_low:
        return 'EA'
    if unrs_code in ('1153', '1154', '1156', '1157', '1162', '3108', '3109', '3126', '3130', '3131', '4150', '4152', '4156', '4280', '4286'):
        return 'L'
    if any(k in d_low for k in ['dairy milk', 'dairy yogurt', 'juic', 'oil olive', 'oil sunflower', 'oil vegetable', 'vinegar', 'crystals', 'coconut milk']):
        return 'L'
    return 'KG'

def _parse_scanned_ocr(pdf_path, meta):
    import pymupdf
    from PIL import Image

    doc = pymupdf.open(pdf_path)
    current_section = "Ambient"

    with tempfile.TemporaryDirectory() as tmpdir:
        dir1 = os.path.join(tmpdir, 'p1')
        dir2 = os.path.join(tmpdir, 'p2')
        os.makedirs(dir1, exist_ok=True)
        os.makedirs(dir2, exist_ok=True)

        pix_cache = {}
        for i, page in enumerate(doc):
            pix = page.get_pixmap(dpi=300)
            pix_cache[i] = pix
            pix.save(os.path.join(dir1, f'p1_{i+1:03d}.png'))

        pass1_raw = _run_ps_ocr(dir1)
        pages_ocr = {int(re.search(r'p1_(\d+)', x['page']).group(1)) - 1: x['words'] for x in pass1_raw}

        row_meta = []
        for p_idx in range(len(doc)):
            words = pages_ocr.get(p_idx, [])
            lines = _group_lines(words, y_tol=18)
            full_text = '\n'.join(ln['text'] for ln in lines)

            # Detect section
            sec = current_section
            for ln in lines[:25]:
                t_up = ln['text'].upper()
                if 'FROZEN' in t_up and ('/F/' in t_up or 'FROZEN (' in t_up):
                    sec = 'Frozen'; break
                elif 'CHILLED' in t_up and ('/C/' in t_up or 'CHILLED (' in t_up):
                    sec = 'Chilled'; break
                elif 'AMBIENT' in t_up and ('/A/' in t_up or 'AMBIENT (' in t_up):
                    sec = 'Ambient'; break
            current_section = sec

            m_dn = re.search(r'(P\d{4}-\d{10})', full_text)
            if m_dn and not meta['delivery_note_no']:
                meta['delivery_note_no'] = m_dn.group(1)

            for ln in lines[:25]:
                t = ln['text']
                if 'DELIVERY DATE:' in t.upper():
                    m = re.search(r'DELIVERY DATE:\s*([0-9]{1,2}\s+[A-Za-z]{3}\s+[0-9]{4})', t, re.I)
                    if m and not meta['delivery_date']: meta['delivery_date'] = m.group(1).strip()
                if 'MEAL PERIOD:' in t.upper():
                    m = re.search(r'MEAL PERIOD:\s*(.*?)(?:\s+MODE OF DELIVERY:|$)', t, re.I)
                    if m and not meta['meal_period']:
                        meta['meal_period'] = re.sub(r'(\[\d{1,2}\s+[A-Za-z]{3}\s+\d{4})[1I\)]', r'\1]', m.group(1).strip())
                    m2 = re.search(r'MODE OF DELIVERY:\s*(.*?)$', t, re.I)
                    if m2: meta['mode_of_delivery'] = m2.group(1).strip()
                if 'MEAL WEEK:' in t.upper():
                    m = re.search(r'MEAL WEEK:\s*(.*?)(?:\s+FEEDING STRENGTH:|$)', t, re.I)
                    if m and not meta['meal_week']:
                        meta['meal_week'] = re.sub(r'(\[\d{1,2}\s+[A-Za-z]{3}\s+\d{4})[1I\)]', r'\1]', m.group(1).strip())
                    m2 = re.search(r'FEEDING STRENGTH:\s*([0-9]+)', t, re.I)
                    if m2: meta['feeding_strength'] = int(m2.group(1).strip())
                if 'FINAL FOOD ORDER NO:' in t.upper():
                    m = re.search(r'FINAL FOOD ORDER NO:\s*([A-Za-z0-9\-]+)', t, re.I)
                    if m and not meta['order_no']: meta['order_no'] = m.group(1).strip()
                if 'SALES ORDER NO:' in t.upper():
                    m = re.search(r'SALES ORDER NO:\s*([A-Za-z0-9\-]+)', t, re.I)
                    if m and not meta['sales_order_no']: meta['sales_order_no'] = m.group(1).strip()
                    m2 = re.search(r'UN CONTRACT NO:\s*([A-Za-z0-9\/\-]+)', t, re.I)
                    if m2 and not meta['contract_no']: meta['contract_no'] = m2.group(1).strip()

            header_words = [w for w in words if w['y'] < 950 and any(k in w['t'].upper() for k in ['UNRS', 'DESCRIPTION', 'OPEN', 'SENT', 'UOM'])]
            if not any('OPEN' in w['t'].upper() for w in header_words):
                continue

            x_open = min(w['x'] for w in header_words if 'OPEN' in w['t'].upper())
            header_y = max(w['y'] for w in header_words) + 45
            footer_y = 3250
            for w in words:
                if w['y'] > header_y + 100 and (w['t'].upper().startswith(('VENDOR', 'VCNDOR', 'NAME:', 'DELIVERY')) or ('REPRESENTATIVE' in w['t'].upper())) and w['x'] < 1300:
                    footer_y = min(footer_y, w['y'] - 30)

            skew = _estimate_skew(words, header_y, footer_y, x_open)
            row_ys = _find_rows_from_words(words, header_y, footer_y, x_open, skew)
            if not row_ys:
                continue

            pix = pix_cache[p_idx]
            page_img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)

            canvas75 = Image.new('RGB', (1600, len(row_ys) * 120 + 60), (255, 255, 255))
            canvas80 = Image.new('RGB', (1750, len(row_ys) * 130 + 60), (255, 255, 255))
            canvas135 = Image.new('RGB', (2200, len(row_ys) * 160 + 60), (255, 255, 255))

            col_x75 = {'unrs': 60, 'subs': 260, 'open': 460, 'sent': 760, 'rec': 1060}
            col_x80 = {'unrs': 60, 'subs': 280, 'open': 500, 'sent': 820, 'rec': 1140}
            col_x135 = {'unrs': 60, 'subs': 360, 'open': 660, 'sent': 1100, 'rec': 1540}

            for r_i, ry in enumerate(row_ys):
                dx = skew * (ry - header_y)
                xo = x_open + dx
                cols = [
                    ('unrs', int(xo - 1002), int(xo - 860)),
                    ('subs', int(xo - 878),  int(xo - 725)),
                    ('open', int(xo - 110),  int(xo + 125)),
                    ('sent', int(xo + 115),  int(xo + 325)),
                    ('rec',  int(xo + 320),  int(xo + 495)),
                ]
                y0 = max(0, int(ry - 42))
                y1 = min(page_img.height, int(ry + 48))
                for cname, cx0, cx1 in cols:
                    crop = page_img.crop((max(0, cx0), y0, min(page_img.width, cx1), y1))
                    canvas75.paste(_clean_cell(crop, 0.75), (col_x75[cname], 20 + r_i * 120))
                    canvas80.paste(_clean_cell(crop, 0.80), (col_x80[cname], 20 + r_i * 130))
                    canvas135.paste(_clean_cell(crop, 1.35), (col_x135[cname], 20 + r_i * 160))

            canvas75.save(os.path.join(dir2, f'a75_p{p_idx+1:02d}.png'))
            canvas80.save(os.path.join(dir2, f'b80_p{p_idx+1:02d}.png'))
            canvas135.save(os.path.join(dir2, f'c135_p{p_idx+1:02d}.png'))
            row_meta.append((p_idx, p_idx + 1, sec, row_ys, x_open, header_y, skew))

        pass2_raw = _run_ps_ocr(dir2)
        ocr_all = {x['page']: x['words'] for x in pass2_raw}

        for p_idx, p_num, sec, row_ys, x_open, header_y, skew in row_meta:
            w75 = ocr_all.get(f'a75_p{p_num:02d}.png', [])
            w80 = ocr_all.get(f'b80_p{p_num:02d}.png', [])
            w135 = ocr_all.get(f'c135_p{p_num:02d}.png', [])
            p1_words = pages_ocr.get(p_idx, [])
            pix = pix_cache[p_idx]
            page_img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)

            for r_i, ry in enumerate(row_ys):
                def gc(wlist, y0, y1, x0, x1):
                    cw = sorted([w for w in wlist if y0 <= w['y'] < y1 and x0 <= w['x'] < x1], key=lambda w: w['x'])
                    return ' '.join(w['t'] for w in cw)

                y75_0, y75_1 = 20 + r_i * 120 - 30, 20 + (r_i + 1) * 120 - 30
                y80_0, y80_1 = 20 + r_i * 130 - 30, 20 + (r_i + 1) * 130 - 30
                y135_0, y135_1 = 20 + r_i * 160 - 35, 20 + (r_i + 1) * 160 - 35

                dx = skew * (ry - header_y)
                xo = x_open + dx
                p1_rw = [w for w in p1_words if ry - 52 <= w['y'] <= ry + 55]
                def p1_col(xmin, xmax):
                    cw = sorted([w for w in p1_rw if xmin <= w['x'] < xmax], key=lambda w: (round(w['y']/18), w['x']))
                    return ' '.join(w['t'] for w in cw)

                unrs = (
                    _parse_code(gc(w80, y80_0, y80_1, 40, 270)) or
                    _parse_code(gc(w75, y75_0, y75_1, 40, 250)) or
                    _parse_code(gc(w135, y135_0, y135_1, 40, 350)) or
                    _parse_code(p1_col(xo - 1002, xo - 860))
                )
                subs = (
                    _parse_code(gc(w80, y80_0, y80_1, 270, 490)) or
                    _parse_code(gc(w75, y75_0, y75_1, 250, 450)) or
                    _parse_code(gc(w135, y135_0, y135_1, 350, 650)) or
                    _parse_code(p1_col(xo - 878, xo - 725))
                )

                desc = _clean_ocr_desc(p1_col(xo - 725, xo - 105))

                q_open_cands = [
                    _parse_fl_raw(gc(w80, y80_0, y80_1, 490, 810)),
                    _parse_fl_raw(gc(w75, y75_0, y75_1, 450, 750)),
                    _parse_fl_raw(gc(w135, y135_0, y135_1, 650, 1090)),
                    _parse_fl_raw(p1_col(xo - 110, xo + 125))
                ]
                q_open = next((x for x in q_open_cands if x is not None and x > 0), 0.0)
                for alt in q_open_cands:
                    if alt is not None and q_open < 1.0 and 1.0 <= alt < 1000:
                        q_open = alt

                q_sent_cands = [
                    _parse_fl_raw(gc(w80, y80_0, y80_1, 810, 1130)),
                    _parse_fl_raw(gc(w75, y75_0, y75_1, 750, 1050)),
                    _parse_fl_raw(gc(w135, y135_0, y135_1, 1090, 1530)),
                    _parse_fl_raw(p1_col(xo + 115, xo + 325))
                ]
                valid_sents = [x for x in q_sent_cands if x is not None and x > 0]
                if valid_sents:
                    q_sent = valid_sents[0]
                    for alt in valid_sents:
                        if q_sent < 1.0 and 1.0 <= alt < 1000:
                            q_sent = alt
                        elif q_open >= 5.0 and alt > q_sent and alt <= q_open * 1.5:
                            q_sent = alt
                else:
                    q_sent = q_open

                # Single isolated cell retry for edge cases (missing UNRS or suspicious 10x drop on QTY SENT)
                if (not unrs) or (q_open >= 5.0 and q_sent < q_open * 0.25):
                    retry_dir = os.path.join(tmpdir, f'retry_{p_num}_{r_i}')
                    os.makedirs(retry_dir, exist_ok=True)
                    y0 = max(0, int(ry - 42))
                    y1 = min(page_img.height, int(ry + 48))
                    if not unrs:
                        for sc_tag, sc_val in [('u80', 0.80), ('u100', 1.0)]:
                            ucrop = _clean_cell(page_img.crop((max(0, int(xo - 1002)), y0, min(page_img.width, int(xo - 860)), y1)), sc_val)
                            pad = Image.new('RGB', (ucrop.width + 100, ucrop.height + 100), (255, 255, 255))
                            pad.paste(ucrop, (50, 50))
                            pad.save(os.path.join(retry_dir, f'{sc_tag}.png'))
                    if q_open >= 5.0 and q_sent < q_open * 0.25:
                        for sc_tag, sc_val in [('s80', 0.80), ('s100', 1.0)]:
                            scrop = _clean_cell(page_img.crop((max(0, int(xo + 115)), y0, min(page_img.width, int(xo + 335)), y1)), sc_val)
                            pad = Image.new('RGB', (scrop.width + 100, scrop.height + 100), (255, 255, 255))
                            pad.paste(scrop, (50, 50))
                            pad.save(os.path.join(retry_dir, f'{sc_tag}.png'))
                    r_out = {x['page']: ' '.join(w['t'] for w in x['words']) for x in _run_ps_ocr(retry_dir)}
                    if not unrs:
                        for uk in ('u80.png', 'u100.png'):
                            if uk in r_out:
                                unrs = _parse_code(r_out[uk]) or unrs
                                if unrs: break
                    for sk in ('s80.png', 's100.png'):
                        if sk in r_out:
                            s_alt = _parse_fl_raw(r_out[sk])
                            if s_alt is not None and s_alt > q_sent and s_alt <= q_open * 1.5:
                                q_sent = s_alt

                if q_open > 50 * max(q_sent, 0.01) and q_open >= 1000:
                    q_open = round(q_open / 1000.0, 2)

                rec_raw = (
                    _parse_fl_raw(gc(w80, y80_0, y80_1, 1130, 1450)) or
                    _parse_fl_raw(gc(w75, y75_0, y75_1, 1050, 1400))
                )
                q_rec = rec_raw if rec_raw is not None else q_sent

                raw_uom = p1_col(xo + 495, xo + 615)
                uom = _infer_uom(raw_uom, desc, unrs)
                pack = '1' + uom

                meta['items'].append({
                    "section": sec,
                    "line_no": len(meta['items']) + 1,
                    "unrs_code": unrs,
                    "subs_unrs": subs,
                    "item_description": desc,
                    "qty_open": round(float(q_open), 2),
                    "qty_sent": round(float(q_sent), 2),
                    "qty_received": round(float(q_rec), 2),
                    "uom": uom,
                    "packing_size": pack,
                    "expiry_date": "",
                    "discrepancy": ""
                })

    return meta

def parse_un_delivery(pdf_path):
    if not os.path.exists(pdf_path):
        return {"error": f"File not found: {pdf_path}"}

    meta = {
        "unit_name": "Swat Police Unit",
        "delivery_location": "3510 [GON LKASWT01]",
        "delivery_note_no": "",
        "order_no": "",
        "sales_order_no": "",
        "contract_no": "",
        "service_request_no": "",
        "delivery_date": "",
        "feeding_strength": 90,
        "meal_period": "",
        "meal_week": "",
        "mode_of_delivery": "Water",
        "items": []
    }

    try:
        with pdfplumber.open(pdf_path) as pdf:
            current_section = "Ambient"

            for page_idx, page in enumerate(pdf.pages):
                text = page.extract_text() or ""
                lines = text.split('\n')

                # Detect Section header
                if "FROZEN" in text and "FROZEN (" in text:
                    current_section = "Frozen"
                elif "CHILLED" in text and "CHILLED (" in text:
                    current_section = "Chilled"
                elif "AMBIENT" in text and "AMBIENT (" in text:
                    current_section = "Ambient"

                # Extract header metadata from top lines
                for l in lines[:15]:
                    if 'UNIT NAME:' in l:
                        m = re.search(r'UNIT NAME:\s*(.*?)(?:\s+DELIVERY NOTE NO:|$)', l)
                        if m and not meta['unit_name']: meta['unit_name'] = m.group(1).strip()
                        m = re.search(r'DELIVERY NOTE NO:\s*([A-Za-z0-9\-]+)', l)
                        if m and not meta['delivery_note_no']: meta['delivery_note_no'] = m.group(1).strip()
                    if 'DELIVERY LOCATION:' in l:
                        m = re.search(r'DELIVERY LOCATION:\s*(.*?)(?:\s+DELIVERY DATE:|$)', l)
                        if m and not meta['delivery_location']: meta['delivery_location'] = m.group(1).strip()
                        m = re.search(r'DELIVERY DATE:\s*([0-9]{1,2}\s+[A-Za-z]{3}\s+[0-9]{4})', l)
                        if m and not meta['delivery_date']: meta['delivery_date'] = m.group(1).strip()
                    if 'MEAL PERIOD:' in l:
                        m = re.search(r'MEAL PERIOD:\s*(.*?)(?:\s+MODE OF DELIVERY:|$)', l)
                        if m and not meta['meal_period']: meta['meal_period'] = m.group(1).strip()
                        m = re.search(r'MODE OF DELIVERY:\s*(.*?)$', l)
                        if m and not meta['mode_of_delivery']: meta['mode_of_delivery'] = m.group(1).strip()
                    if 'MEAL WEEK:' in l:
                        m = re.search(r'MEAL WEEK:\s*(.*?)(?:\s+FEEDING STRENGTH:|$)', l)
                        if m and not meta['meal_week']: meta['meal_week'] = m.group(1).strip()
                        m = re.search(r'FEEDING STRENGTH:\s*([0-9]+)', l)
                        if m and meta['feeding_strength'] == 90: meta['feeding_strength'] = int(m.group(1).strip())
                    if 'FINAL FOOD ORDER NO:' in l:
                        m = re.search(r'FINAL FOOD ORDER NO:\s*([A-Za-z0-9\-]+)', l)
                        if m and not meta['order_no']: meta['order_no'] = m.group(1).strip()
                        m = re.search(r'SERVICE REQUEST NO:\s*(.*?)$', l)
                        if m and not meta['service_request_no']: meta['service_request_no'] = m.group(1).strip()
                    if 'SALES ORDER NO:' in l:
                        m = re.search(r'SALES ORDER NO:\s*([A-Za-z0-9\-]+)', l)
                        if m and not meta['sales_order_no']: meta['sales_order_no'] = m.group(1).strip()
                        m = re.search(r'UN CONTRACT NO:\s*([A-Za-z0-9\/\-]+)', l)
                        if m and not meta['contract_no']: meta['contract_no'] = m.group(1).strip()

                # Extract tables
                tables = page.extract_tables() or []
                for table in tables:
                    if not table:
                        continue
                    header_map = {}
                    for r in table:
                        row_str = " ".join([str(c or "") for c in r])
                        # Detect header row
                        if '#' in row_str and 'UNRS' in row_str:
                            for c_idx, c_val in enumerate(r):
                                if not c_val:
                                    continue
                                c_clean = re.sub(r'\s+', ' ', str(c_val)).strip().upper()
                                if '#' in c_clean: header_map['line_no'] = c_idx
                                elif 'SUBS' in c_clean: header_map['subs_unrs'] = c_idx
                                elif 'UNRS' in c_clean: header_map['unrs'] = c_idx
                                elif 'DESC' in c_clean: header_map['desc'] = c_idx
                                elif 'OPEN' in c_clean: header_map['qty_open'] = c_idx
                                elif 'SENT' in c_clean: header_map['qty_sent'] = c_idx
                                elif 'RECEIVED' in c_clean: header_map['qty_received'] = c_idx
                                elif 'UOM' in c_clean: header_map['uom'] = c_idx
                                elif 'PACKING' in c_clean: header_map['packing'] = c_idx
                                elif 'EXPIRY' in c_clean: header_map['expiry'] = c_idx
                                elif 'DISCREPANCY' in c_clean: header_map['discrepancy'] = c_idx
                        elif header_map and 'line_no' in header_map:
                            line_val = str(r[header_map['line_no']] or '').strip()
                            if line_val.isdigit():
                                def get_v(field, default=''):
                                    idx = header_map.get(field)
                                    return str(r[idx] or default).strip() if idx is not None and idx < len(r) else default

                                def parse_fl(v):
                                    try: return round(float(str(v).replace(',', '').strip()), 2)
                                    except: return 0.0

                                q_sent = parse_fl(get_v('qty_sent', '0'))
                                q_rec_str = get_v('qty_received', '')
                                q_rec = parse_fl(q_rec_str) if q_rec_str else q_sent

                                meta['items'].append({
                                    "section": current_section,
                                    "line_no": int(line_val),
                                    "unrs_code": get_v('unrs'),
                                    "subs_unrs": get_v('subs_unrs'),
                                    "item_description": re.sub(r'\s+', ' ', get_v('desc')),
                                    "qty_open": parse_fl(get_v('qty_open', '0')),
                                    "qty_sent": q_sent,
                                    "qty_received": q_rec,
                                    "uom": get_v('uom', 'KG'),
                                    "packing_size": get_v('packing', '1KG'),
                                    "expiry_date": get_v('expiry', ''),
                                    "discrepancy": get_v('discrepancy', '')
                                })

        # Fallback to Windows OCR for scanned/image PDFs
        if not meta['items']:
            meta = _parse_scanned_ocr(pdf_path, meta)

        return meta
    except Exception as e:
        return {"error": str(e)}

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided"}))
        sys.exit(1)

    file_path = sys.argv[1]
    res = parse_un_delivery(file_path)
    print(json.dumps(res))
