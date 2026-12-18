#!/usr/bin/env python3
import sys, os, json, datetime
from fpdf import FPDF
from fpdf.enums import XPos, YPos

class RationsPDF(FPDF):
    def __init__(self, source='sl', orientation='L'):
        super().__init__(orientation=orientation, unit='mm', format='A4')
        self.source = source
        self.set_auto_page_break(auto=True, margin=15)
        
        # Load Arial Unicode font if on Windows
        if os.path.exists(r'C:\Windows\Fonts\arial.ttf'):
            self.add_font('Arial', '', r'C:\Windows\Fonts\arial.ttf')
            self.add_font('Arial', 'B', r'C:\Windows\Fonts\arialbd.ttf')
            self.add_font('Arial', 'I', r'C:\Windows\Fonts\ariali.ttf')
            self.font_family = 'Arial'
        else:
            self.font_family = 'Helvetica'

    def footer(self):
        self.set_y(-12)
        self.set_font(self.font_family, 'I', 8)
        self.set_text_color(120, 120, 120)
        self.cell(0, 10, f"Page {self.page_no()}/{{nb}}  |  Sri Lanka Police Contingent (FPU)  |  Haiti Mission", align='C')

def build_pdf_report(output_path, payload):
    source = payload.get('source', 'sl')
    source_label = payload.get('source_label', 'Sri Lanka Contingent Stock')
    period = payload.get('period', 'daily')
    date_range = payload.get('date_range', {})
    period_label = date_range.get('label', '')
    summary = payload.get('summary', {})
    items = payload.get('items', [])
    raw_issues = payload.get('raw_issues', [])
    dates = date_range.get('dates', [])

    # Orientation: Portrait for daily, Landscape for weekly and monthly
    orientation = 'P' if period == 'daily' else 'L'
    pdf = RationsPDF(source=source, orientation=orientation)
    pdf.alias_nb_pages()
    pdf.add_page()
    fn = pdf.font_family

    page_width = pdf.epw # effective page width in mm

    # Colors
    is_sl = (source == 'sl')
    # Primary accent
    primary_r, primary_g, primary_b = (180, 83, 9) if is_sl else (3, 105, 161)
    # Header fill
    hdr_r, hdr_g, hdr_b = (254, 243, 199) if is_sl else (224, 242, 254)

    # 1. Header Block
    pdf.set_font(fn, 'B', 13)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 7, 'SRI LANKA FORMED POLICE UNIT (FPU) - HAITI MISSION (MSS / MINUSTAH)', align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.set_font(fn, 'B', 11)
    pdf.set_text_color(primary_r, primary_g, primary_b)
    pdf.cell(0, 6, f"{source_label.upper()} - {period.upper()} RATIONS AUDIT REPORT", align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.set_font(fn, 'I', 8.5)
    pdf.set_text_color(100, 116, 139)
    gen_time = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    pdf.cell(0, 5, f"Reporting Period: {period_label}   |   Generated: {gen_time}", align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.ln(3)

    # 2. Summary Mini-Cards Box
    pdf.set_fill_color(248, 250, 252)
    pdf.set_draw_color(226, 232, 240)
    pdf.rect(pdf.get_x(), pdf.get_y(), page_width, 14, style='FD')

    col_w = page_width / 4
    init_y = pdf.get_y()

    # Box 1: Total Volume
    pdf.set_xy(pdf.get_x(), init_y + 1.5)
    pdf.set_font(fn, 'B', 7)
    pdf.set_text_color(100, 116, 139)
    pdf.cell(col_w, 4, 'TOTAL VOLUME ISSUED', align='C', new_x=XPos.RIGHT, new_y=YPos.TOP)
    pdf.cell(col_w, 4, 'UNIQUE ITEMS ISSUED', align='C', new_x=XPos.RIGHT, new_y=YPos.TOP)
    pdf.cell(col_w, 4, 'KITCHEN ISSUE EVENTS', align='C', new_x=XPos.RIGHT, new_y=YPos.TOP)
    pdf.cell(col_w, 4, 'REPORTING SCOPE', align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.set_font(fn, 'B', 10)
    pdf.set_text_color(primary_r, primary_g, primary_b)
    tot_vol = f"{summary.get('total_quantity_issued', 0):,.2f} units"
    pdf.cell(col_w, 6, tot_vol, align='C', new_x=XPos.RIGHT, new_y=YPos.TOP)

    pdf.set_text_color(30, 41, 59)
    tot_items = f"{summary.get('total_items_issued', 0)} Items"
    pdf.cell(col_w, 6, tot_items, align='C', new_x=XPos.RIGHT, new_y=YPos.TOP)

    tot_events = f"{summary.get('total_issue_events', 0)} Records"
    pdf.cell(col_w, 6, tot_events, align='C', new_x=XPos.RIGHT, new_y=YPos.TOP)

    pdf.set_text_color(5, 150, 105)
    pdf.cell(col_w, 6, f"{period.upper()} AUDIT", align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.set_y(init_y + 17)

    # 3. Tables based on period
    pdf.set_draw_color(203, 213, 225)

    if period == 'daily':
        # Daily Table (Portrait: page_width ~ 190mm)
        # Columns: # (10), Code (24), Description (60), Category (25), Unit (14), Qty (24), Notes (33)
        cols = [
            ('#', 10, 'C'),
            ('Item Code', 24, 'C'),
            ('Item Description', 60, 'L'),
            ('Category', 25, 'C'),
            ('Unit', 14, 'C'),
            ('Qty Issued', 24, 'R'),
            ('Reason / Notes', page_width - (10+24+60+25+14+24), 'L')
        ]

        # Draw Header
        pdf.set_fill_color(hdr_r, hdr_g, hdr_b)
        pdf.set_font(fn, 'B', 8.5)
        pdf.set_text_color(15, 23, 42)
        for name, w, al in cols:
            pdf.cell(w, 8, name, 1, 0, 'C', fill=True)
        pdf.ln(8)

        # Draw Rows
        pdf.set_font(fn, '', 8)
        data_list = raw_issues if raw_issues else items
        tot_sum = 0
        for i, row in enumerate(data_list, start=1):
            qty = float(row.get('quantity') or row.get('total_issued') or 0)
            tot_sum += qty
            fill_row = (i % 2 == 0)
            pdf.set_fill_color(248, 250, 252)

            pdf.set_text_color(100, 116, 139)
            pdf.cell(cols[0][1], 6.5, str(i), 1, 0, 'C', fill=fill_row)

            pdf.set_text_color(primary_r, primary_g, primary_b)
            pdf.set_font(fn, 'B', 8)
            code_str = str(row.get('item_code') or row.get('code') or '')
            pdf.cell(cols[1][1], 6.5, code_str, 1, 0, 'C', fill=fill_row)

            pdf.set_text_color(15, 23, 42)
            name_str = str(row.get('item_name') or row.get('name') or '')[:36]
            pdf.set_font(fn, '', 8)
            pdf.cell(cols[2][1], 6.5, name_str, 1, 0, 'L', fill=fill_row)

            cat_str = str(row.get('category') or '')[:14]
            pdf.cell(cols[3][1], 6.5, cat_str, 1, 0, 'C', fill=fill_row)

            unit_str = str(row.get('unit') or '')
            pdf.cell(cols[4][1], 6.5, unit_str, 1, 0, 'C', fill=fill_row)

            pdf.set_font(fn, 'B', 8)
            pdf.set_text_color(primary_r, primary_g, primary_b)
            pdf.cell(cols[5][1], 6.5, f"-{qty:,.2f}", 1, 0, 'R', fill=fill_row)

            pdf.set_font(fn, 'I', 7.5)
            pdf.set_text_color(100, 116, 139)
            note_str = str(row.get('notes') or 'Daily Mess Issue')[:32]
            pdf.cell(cols[6][1], 6.5, note_str, 1, 1, 'L', fill=fill_row)

        # Footer Row (Totals)
        pdf.set_font(fn, 'B', 8.5)
        pdf.set_fill_color(241, 245, 249)
        pdf.set_text_color(15, 23, 42)
        sum_w = cols[0][1] + cols[1][1] + cols[2][1] + cols[3][1] + cols[4][1]
        pdf.cell(sum_w, 7.5, 'TOTAL QUANTITY ISSUED:', 1, 0, 'R', fill=True)
        pdf.set_text_color(primary_r, primary_g, primary_b)
        pdf.cell(cols[5][1], 7.5, f"-{tot_sum:,.2f}", 1, 0, 'R', fill=True)
        pdf.set_text_color(100, 116, 139)
        pdf.cell(cols[6][1], 7.5, f"{len(data_list)} item records", 1, 1, 'L', fill=True)

    elif period == 'weekly':
        # Weekly Table (Landscape: page_width ~ 277mm)
        # # (8), Code (22), Description (52), Cat (22), Unit (12), [7 days: 7 x 17 = 119], Total (24), Stock (18) = 277mm
        day_w = 17
        cols = [
            ('#', 8),
            ('Code', 22),
            ('Item Description', 52),
            ('Category', 22),
            ('Unit', 12),
        ]
        total_w = 24
        stock_w = page_width - (8 + 22 + 52 + 22 + 12 + (len(dates) * day_w) + total_w)

        # Draw Header
        pdf.set_fill_color(hdr_r, hdr_g, hdr_b)
        pdf.set_font(fn, 'B', 8)
        pdf.set_text_color(15, 23, 42)
        for name, w in cols:
            pdf.cell(w, 8, name, 1, 0, 'C', fill=True)
        for d in dates:
            d_hdr = f"{d.get('day')} {d.get('day_num')}"
            pdf.cell(day_w, 8, d_hdr, 1, 0, 'C', fill=True)
        pdf.cell(total_w, 8, 'Total Qty', 1, 0, 'C', fill=True)
        pdf.cell(stock_w, 8, 'Stock', 1, 1, 'C', fill=True)

        # Draw Rows
        pdf.set_font(fn, '', 7.5)
        tot_weekly_sum = 0
        day_sums = {d.get('date'): 0 for d in dates}
        for i, it in enumerate(items, start=1):
            tot_issued = float(it.get('total_issued', 0))
            tot_weekly_sum += tot_issued
            fill_row = (i % 2 == 0)
            pdf.set_fill_color(248, 250, 252)

            pdf.set_text_color(100, 116, 139)
            pdf.cell(cols[0][1], 6, str(i), 1, 0, 'C', fill=fill_row)

            pdf.set_text_color(primary_r, primary_g, primary_b)
            pdf.set_font(fn, 'B', 7.5)
            pdf.cell(cols[1][1], 6, str(it.get('code') or ''), 1, 0, 'C', fill=fill_row)

            pdf.set_text_color(15, 23, 42)
            pdf.set_font(fn, '', 7.5)
            pdf.cell(cols[2][1], 6, str(it.get('name') or '')[:30], 1, 0, 'L', fill=fill_row)
            pdf.cell(cols[3][1], 6, str(it.get('category') or '')[:12], 1, 0, 'C', fill=fill_row)
            pdf.cell(cols[4][1], 6, str(it.get('unit') or ''), 1, 0, 'C', fill=fill_row)

            daily_map = it.get('daily_map', {})
            for d in dates:
                dt_key = d.get('date')
                val = float(daily_map.get(dt_key, 0))
                day_sums[dt_key] += val
                if val > 0:
                    pdf.set_font(fn, 'B', 7)
                    pdf.set_text_color(primary_r, primary_g, primary_b)
                    pdf.cell(day_w, 6, f"{val:,.1f}", 1, 0, 'R', fill=fill_row)
                else:
                    pdf.set_font(fn, '', 7)
                    pdf.set_text_color(180, 180, 180)
                    pdf.cell(day_w, 6, "-", 1, 0, 'C', fill=fill_row)

            pdf.set_font(fn, 'B', 7.5)
            pdf.set_text_color(primary_r, primary_g, primary_b)
            pdf.cell(total_w, 6, f"{tot_issued:,.2f}", 1, 0, 'R', fill=fill_row)

            pdf.set_font(fn, '', 7.5)
            pdf.set_text_color(100, 116, 139)
            pdf.cell(stock_w, 6, f"{float(it.get('stock_level', 0)):,.0f}", 1, 1, 'R', fill=fill_row)

        # Weekly Totals Row
        pdf.set_font(fn, 'B', 7.5)
        pdf.set_fill_color(241, 245, 249)
        pdf.set_text_color(15, 23, 42)
        base_w = sum(c[1] for c in cols)
        pdf.cell(base_w, 7, 'DAILY TOTALS:', 1, 0, 'R', fill=True)
        for d in dates:
            d_val = day_sums.get(d.get('date'), 0)
            pdf.set_text_color(primary_r, primary_g, primary_b)
            pdf.cell(day_w, 7, f"{d_val:,.1f}" if d_val > 0 else "-", 1, 0, 'R' if d_val > 0 else 'C', fill=True)

        pdf.cell(total_w, 7, f"{tot_weekly_sum:,.2f}", 1, 0, 'R', fill=True)
        pdf.set_text_color(100, 116, 139)
        pdf.cell(stock_w, 7, 'Grand Total', 1, 1, 'C', fill=True)

    else: # monthly
        # Monthly Table (Landscape: page_width ~ 277mm)
        # # (10), Code (28), Description (75), Category (35), Unit (16), Est. Open (34), Monthly Issued (35), Closing Stock (30), Events (14) = 277mm
        cols = [
            ('#', 10, 'C'),
            ('Item Code', 28, 'C'),
            ('Item Description', 75, 'L'),
            ('Category', 35, 'C'),
            ('Unit', 16, 'C'),
            ('Est. Opening', 34, 'R'),
            ('Monthly Issued', 35, 'R'),
            ('Closing Stock', 30, 'R'),
            ('Events', 14, 'C'),
        ]

        # Draw Header
        pdf.set_fill_color(hdr_r, hdr_g, hdr_b)
        pdf.set_font(fn, 'B', 8.5)
        pdf.set_text_color(15, 23, 42)
        for name, w, al in cols:
            pdf.cell(w, 8, name, 1, 0, 'C', fill=True)
        pdf.ln(8)

        # Draw Rows
        pdf.set_font(fn, '', 8)
        tot_monthly_sum = 0
        for i, it in enumerate(items, start=1):
            tot_issued = float(it.get('total_issued', 0))
            tot_monthly_sum += tot_issued
            fill_row = (i % 2 == 0)
            pdf.set_fill_color(248, 250, 252)

            pdf.set_text_color(100, 116, 139)
            pdf.cell(cols[0][1], 6.5, str(i), 1, 0, 'C', fill=fill_row)

            pdf.set_text_color(primary_r, primary_g, primary_b)
            pdf.set_font(fn, 'B', 8)
            pdf.cell(cols[1][1], 6.5, str(it.get('code') or ''), 1, 0, 'C', fill=fill_row)

            pdf.set_text_color(15, 23, 42)
            pdf.set_font(fn, '', 8)
            pdf.cell(cols[2][1], 6.5, str(it.get('name') or '')[:42], 1, 0, 'L', fill=fill_row)
            pdf.cell(cols[3][1], 6.5, str(it.get('category') or '')[:18], 1, 0, 'C', fill=fill_row)
            pdf.cell(cols[4][1], 6.5, str(it.get('unit') or ''), 1, 0, 'C', fill=fill_row)

            pdf.set_text_color(71, 85, 105)
            open_stock = float(it.get('estimated_opening_stock', 0))
            pdf.cell(cols[5][1], 6.5, f"{open_stock:,.2f}", 1, 0, 'R', fill=fill_row)

            pdf.set_font(fn, 'B', 8)
            pdf.set_text_color(primary_r, primary_g, primary_b)
            pdf.cell(cols[6][1], 6.5, f"-{tot_issued:,.2f}", 1, 0, 'R', fill=fill_row)

            pdf.set_font(fn, 'B', 8)
            pdf.set_text_color(5, 150, 105)
            pdf.cell(cols[7][1], 6.5, f"{float(it.get('stock_level', 0)):,.2f}", 1, 0, 'R', fill=fill_row)

            pdf.set_font(fn, '', 8)
            pdf.set_text_color(100, 116, 139)
            pdf.cell(cols[8][1], 6.5, str(it.get('issue_count', 0)), 1, 1, 'C', fill=fill_row)

        # Monthly Total Row
        pdf.set_font(fn, 'B', 8.5)
        pdf.set_fill_color(241, 245, 249)
        pdf.set_text_color(15, 23, 42)
        base_w = cols[0][1] + cols[1][1] + cols[2][1] + cols[3][1] + cols[4][1] + cols[5][1]
        pdf.cell(base_w, 7.5, 'TOTAL MONTHLY CONSUMPTION:', 1, 0, 'R', fill=True)
        pdf.set_text_color(primary_r, primary_g, primary_b)
        pdf.cell(cols[6][1], 7.5, f"-{tot_monthly_sum:,.2f}", 1, 0, 'R', fill=True)
        pdf.set_text_color(100, 116, 139)
        pdf.cell(cols[7][1] + cols[8][1], 7.5, f"{len(items)} active items", 1, 1, 'L', fill=True)

    # 4. Official Signatures Block
    pdf.ln(8)
    sig_w = page_width / 3
    pdf.set_font(fn, 'B', 8)
    pdf.set_text_color(71, 85, 105)

    pdf.cell(sig_w, 5, "........................................................", 0, 0, 'C')
    pdf.cell(sig_w, 5, "........................................................", 0, 0, 'C')
    pdf.cell(sig_w, 5, "........................................................", 0, 1, 'C')

    pdf.set_font(fn, 'B', 8.5)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(sig_w, 4, "PREPARED BY", 0, 0, 'C')
    pdf.cell(sig_w, 4, "VERIFIED BY", 0, 0, 'C')
    pdf.cell(sig_w, 4, "APPROVED BY", 0, 1, 'C')

    pdf.set_font(fn, '', 7.5)
    pdf.set_text_color(100, 116, 139)
    pdf.cell(sig_w, 4, "Mess Sergeant / Ration NCO", 0, 0, 'C')
    pdf.cell(sig_w, 4, "Mess Officer / Logistics Officer", 0, 0, 'C')
    pdf.cell(sig_w, 4, "Contingent Commander / FPU Commander", 0, 1, 'C')

    pdf.output(output_path)
    return True

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: generate_rations_report_pdf.py <output_pdf> <payload_json>")
        sys.exit(1)

    out_pdf = sys.argv[1]
    in_json = sys.argv[2]

    with open(in_json, 'r', encoding='utf-8') as f:
        payload_data = json.load(f)

    build_pdf_report(out_pdf, payload_data)
    print(f"Generated PDF: {out_pdf}")
