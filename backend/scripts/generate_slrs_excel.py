#!/usr/bin/env python3
import sys, os, json, datetime
try:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
except ImportError:
    print(json.dumps({"error": "openpyxl is required"}))
    sys.exit(1)

def build_slrs_excel(output_path, payload):
    start_date = payload.get('start_date', '2026-11-26')
    end_date = payload.get('end_date', '2026-12-09')
    dates = payload.get('dates', [])
    items = payload.get('items', [])
    consumption_map = payload.get('consumption_map', {})
    if not isinstance(consumption_map, dict):
        consumption_map = {}

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "SLRS Daily Matrix"

    # Setup Landscape A4 print properties
    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_margins.left = 0.3
    ws.page_margins.right = 0.3
    ws.page_margins.top = 0.4
    ws.page_margins.bottom = 0.4

    # Fonts & Styles
    font_title = Font(name="Calibri", size=14, bold=True, color="1E3A8A")
    font_subtitle = Font(name="Calibri", size=10, bold=True, color="475569")
    font_meta = Font(name="Calibri", size=9, italic=True, color="64748B")

    font_header = Font(name="Calibri", size=9, bold=True, color="000000")
    font_date_hdr = Font(name="Calibri", size=8.5, bold=True, color="1E293B")
    font_code = Font(name="Calibri", size=9, bold=True, color="92400E")
    font_item = Font(name="Calibri", size=9, bold=False, color="0F172A")
    font_unit = Font(name="Calibri", size=8.5, italic=True, color="64748B")
    font_val = Font(name="Calibri", size=9, bold=False, color="000000")
    font_total = Font(name="Calibri", size=9, bold=True, color="1E3A8A")
    font_grand_total = Font(name="Calibri", size=9.5, bold=True, color="000000")

    fill_header = PatternFill(start_color="E2E8F0", end_color="E2E8F0", fill_type="solid")
    fill_date_hdr = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
    fill_total_hdr = PatternFill(start_color="DBEAFE", end_color="DBEAFE", fill_type="solid")
    fill_grand_total = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
    fill_zebra = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")

    thin_border_side = Side(border_style="thin", color="CBD5E1")
    border_cell = Border(left=thin_border_side, right=thin_border_side, top=thin_border_side, bottom=thin_border_side)
    double_bottom_side = Side(border_style="double", color="1E293B")
    border_total_row = Border(left=thin_border_side, right=thin_border_side, top=thin_border_side, bottom=double_bottom_side)

    # 1. Title Block (Rows 1-3)
    total_cols = 3 + len(dates) + 1  # SLRS No, Item, Unit, ...dates, Total
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=total_cols)
    cell_title = ws.cell(row=1, column=1, value="SRI LANKA CONTINGENT (STF 45) — MINUSTAH / HAITI MISSION")
    cell_title.font = font_title
    cell_title.alignment = Alignment(horizontal="center", vertical="center")

    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=total_cols)
    cell_sub = ws.cell(row=2, column=1, value=f"SLRS DAILY CONSUMPTION & ISSUE RETURN MATRIX (PERIOD: {start_date.replace('-', '.')} – {end_date.replace('-', '.')})")
    cell_sub.font = font_subtitle
    cell_sub.alignment = Alignment(horizontal="center", vertical="center")

    ws.merge_cells(start_row=3, start_column=1, end_row=3, end_column=total_cols)
    cell_meta = ws.cell(row=3, column=1, value=f"Unit: SWAT Police Unit (GON LKASWT01) | Format: A4 Landscape | Items Count: {len(items)} | Printed: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}")
    cell_meta.font = font_meta
    cell_meta.alignment = Alignment(horizontal="center", vertical="center")

    # Row 4 is blank
    header_row = 5

    # 2. Table Headers (Row 5)
    headers = ["SLRS Number", "Item Description", "Unit"]
    for d in dates:
        headers.append(d.get('formatted', d.get('date', '')))
    headers.append("TOTAL")

    for col_idx, h_text in enumerate(headers, start=1):
        cell = ws.cell(row=header_row, column=col_idx, value=h_text)
        cell.font = font_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border_cell
        if col_idx <= 3:
            cell.fill = fill_header
        elif col_idx == len(headers):
            cell.fill = fill_total_hdr
        else:
            cell.fill = fill_date_hdr

    ws.row_dimensions[header_row].height = 24

    # 3. Data Rows
    current_row = header_row + 1
    col_daily_sums = [0.0] * len(dates)
    grand_total_sum = 0.0

    for idx, item in enumerate(items):
        item_id = str(item.get('id', ''))
        item_code = item.get('item_code') or item.get('slrs_code') or f"SLRS-{(idx+1):03d}"
        item_name = item.get('name', 'Item')
        unit = item.get('unit', '')

        item_issues = consumption_map.get(item_id, {})
        row_sum = 0.0

        # Fill Row
        c1 = ws.cell(row=current_row, column=1, value=item_code)
        c1.font = font_code
        c1.alignment = Alignment(horizontal="center", vertical="center")
        c1.border = border_cell

        c2 = ws.cell(row=current_row, column=2, value=item_name)
        c2.font = font_item
        c2.alignment = Alignment(horizontal="left", vertical="center")
        c2.border = border_cell

        c3 = ws.cell(row=current_row, column=3, value=unit)
        c3.font = font_unit
        c3.alignment = Alignment(horizontal="center", vertical="center")
        c3.border = border_cell

        is_even = (idx % 2 == 1)

        # Dates columns
        for d_idx, d_obj in enumerate(dates):
            col_pos = 4 + d_idx
            d_key = d_obj.get('formatted', d_obj.get('date', ''))
            qty = float(item_issues.get(d_key, 0.0))
            row_sum += qty
            col_daily_sums[d_idx] += qty

            val_cell = ws.cell(row=current_row, column=col_pos)
            val_cell.border = border_cell
            val_cell.font = font_val
            val_cell.alignment = Alignment(horizontal="right", vertical="center")
            if is_even:
                val_cell.fill = fill_zebra

            if qty > 0:
                val_cell.value = round(qty, 2)
                val_cell.number_format = "#,##0.00"
            else:
                val_cell.value = "—"
                val_cell.alignment = Alignment(horizontal="center", vertical="center")

        # Row Total
        c_tot = ws.cell(row=current_row, column=total_cols, value=round(row_sum, 2) if row_sum > 0 else "—")
        c_tot.font = font_total
        c_tot.alignment = Alignment(horizontal="right", vertical="center") if row_sum > 0 else Alignment(horizontal="center", vertical="center")
        c_tot.border = border_cell
        c_tot.fill = fill_total_hdr
        if row_sum > 0:
            c_tot.number_format = "#,##0.00"

        grand_total_sum += row_sum
        ws.row_dimensions[current_row].height = 18
        current_row += 1

    # 4. Total Disbursed Row
    ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=3)
    tot_lbl = ws.cell(row=current_row, column=1, value="DAILY TOTAL QUANTITY DISBURSED")
    tot_lbl.font = font_grand_total
    tot_lbl.alignment = Alignment(horizontal="right", vertical="center")
    tot_lbl.border = border_total_row
    tot_lbl.fill = fill_grand_total

    ws.cell(row=current_row, column=2).border = border_total_row
    ws.cell(row=current_row, column=3).border = border_total_row

    for d_idx, sum_val in enumerate(col_daily_sums):
        col_pos = 4 + d_idx
        c_sum = ws.cell(row=current_row, column=col_pos, value=round(sum_val, 2) if sum_val > 0 else "—")
        c_sum.font = font_grand_total
        c_sum.border = border_total_row
        c_sum.fill = fill_grand_total
        c_sum.alignment = Alignment(horizontal="right", vertical="center") if sum_val > 0 else Alignment(horizontal="center", vertical="center")
        if sum_val > 0:
            c_sum.number_format = "#,##0.00"

    c_grand = ws.cell(row=current_row, column=total_cols, value=round(grand_total_sum, 2) if grand_total_sum > 0 else "—")
    c_grand.font = font_grand_total
    c_grand.border = border_total_row
    c_grand.fill = fill_total_hdr
    c_grand.alignment = Alignment(horizontal="right", vertical="center") if grand_total_sum > 0 else Alignment(horizontal="center", vertical="center")
    if grand_total_sum > 0:
        c_grand.number_format = "#,##0.00"

    ws.row_dimensions[current_row].height = 22

    # 5. Signature Section (3 rows below table)
    sig_row = current_row + 3
    ws.row_dimensions[sig_row].height = 35

    # Prepared By
    ws.merge_cells(start_row=sig_row, start_column=1, end_row=sig_row, end_column=4)
    sig1 = ws.cell(row=sig_row, column=1, value="......................................................\nPrepared By: Ration NCO (STF 45)")
    sig1.font = Font(name="Calibri", size=9, bold=True)
    sig1.alignment = Alignment(horizontal="center", vertical="bottom", wrap_text=True)

    # Checked By
    mid_start = 5
    mid_end = min(total_cols - 4, mid_start + 4)
    if mid_end > mid_start:
        ws.merge_cells(start_row=sig_row, start_column=mid_start, end_row=sig_row, end_column=mid_end)
        sig2 = ws.cell(row=sig_row, column=mid_start, value="......................................................\nChecked By: Mess Officer (STF 45)")
        sig2.font = Font(name="Calibri", size=9, bold=True)
        sig2.alignment = Alignment(horizontal="center", vertical="bottom", wrap_text=True)

    # Approved By
    ws.merge_cells(start_row=sig_row, start_column=total_cols - 3, end_row=sig_row, end_column=total_cols)
    sig3 = ws.cell(row=sig_row, column=total_cols - 3, value="......................................................\nApproved By: Contingent Commander")
    sig3.font = Font(name="Calibri", size=9, bold=True)
    sig3.alignment = Alignment(horizontal="center", vertical="bottom", wrap_text=True)

    # 6. Column Widths
    ws.column_dimensions['A'].width = 13  # SLRS Number
    ws.column_dimensions['B'].width = 28  # Item Description
    ws.column_dimensions['C'].width = 9   # Unit
    for d_idx in range(len(dates)):
        col_letter = get_column_letter(4 + d_idx)
        ws.column_dimensions[col_letter].width = 11.5  # Date column e.g. 2026.11.26
    tot_letter = get_column_letter(total_cols)
    ws.column_dimensions[tot_letter].width = 12

    wb.save(output_path)
    print("SUCCESS")

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: generate_slrs_excel.py <output_xlsx> <input_json>")
        sys.exit(1)
    
    out_xlsx = sys.argv[1]
    in_json = sys.argv[2]
    with open(in_json, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    build_slrs_excel(out_xlsx, data)
