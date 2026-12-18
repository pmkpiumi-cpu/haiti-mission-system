#!/usr/bin/env python3
import sys, os, json, datetime
try:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
except ImportError:
    print(json.dumps({"error": "openpyxl is required"}))
    sys.exit(1)

def build_rations_report_excel(output_path, payload):
    source = payload.get('source', 'sl')
    source_label = payload.get('source_label', 'Sri Lanka Contingent Stock')
    period = payload.get('period', 'daily')
    date_range = payload.get('date_range', {})
    period_label = date_range.get('label', '')
    summary = payload.get('summary', {})
    items = payload.get('items', [])
    raw_issues = payload.get('raw_issues', [])
    dates = date_range.get('dates', [])

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = f"{source.upper()} {period.capitalize()} Report"

    # Setup Page Properties (A4)
    if period in ['weekly', 'monthly']:
        ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    else:
        ws.page_setup.orientation = ws.ORIENTATION_PORTRAIT

    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_margins.left = 0.4
    ws.page_margins.right = 0.4
    ws.page_margins.top = 0.4
    ws.page_margins.bottom = 0.4

    # Theme colors based on source (Amber for SL, Cyan/Navy for UN)
    primary_color = "B45309" if source == 'sl' else "0369A1"
    header_fill_color = "FEF3C7" if source == 'sl' else "E0F2FE"

    # Styles
    font_main_title = Font(name="Calibri", size=14, bold=True, color="1E293B")
    font_sub_title = Font(name="Calibri", size=11, bold=True, color=primary_color)
    font_meta = Font(name="Calibri", size=9.5, italic=True, color="475569")
    font_hdr = Font(name="Calibri", size=9.5, bold=True, color="0F172A")
    font_cell = Font(name="Calibri", size=9, bold=False, color="000000")
    font_bold_cell = Font(name="Calibri", size=9, bold=True, color="000000")
    font_code = Font(name="Calibri", size=9, bold=True, color=primary_color)
    font_total = Font(name="Calibri", size=10, bold=True, color="000000")

    fill_hdr = PatternFill(start_color=header_fill_color, end_color=header_fill_color, fill_type="solid")
    fill_zebra = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
    fill_total = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")

    thin_side = Side(border_style="thin", color="CBD5E1")
    border_cell = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)
    double_bottom_side = Side(border_style="double", color="0F172A")
    border_total = Border(left=thin_side, right=thin_side, top=thin_side, bottom=double_bottom_side)

    # Determine table columns based on period
    if period == 'daily':
        headers = ["#", "Item Code", "Item Description", "Category", "Unit", "Qty Issued", "Reason / Notes", "Remaining Stock"]
    elif period == 'weekly':
        headers = ["#", "Item Code", "Item Description", "Category", "Unit"]
        for d in dates:
            headers.append(f"{d.get('day')} ({d.get('formatted')})")
        headers.extend(["Total Weekly", "Current Stock"])
    else: # monthly
        headers = ["#", "Item Code", "Item Description", "Category", "Unit", "Est. Opening Stock", "Total Monthly Issued", "Closing Stock", "Issue Events"]

    total_cols = len(headers)

    # 1. Title Block
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=total_cols)
    c1 = ws.cell(row=1, column=1, value="SRI LANKA FORMED POLICE UNIT (FPU) — HAITI MISSION (MSS / MINUSTAH)")
    c1.font = font_main_title
    c1.alignment = Alignment(horizontal="center", vertical="center")

    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=total_cols)
    c2 = ws.cell(row=2, column=1, value=f"{source_label.upper()} — {period.upper()} CONSUMPTION & RATION REPORT")
    c2.font = font_sub_title
    c2.alignment = Alignment(horizontal="center", vertical="center")

    ws.merge_cells(start_row=3, start_column=1, end_row=3, end_column=total_cols)
    gen_time = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    c3 = ws.cell(row=3, column=1, value=f"Reporting Period: {period_label}  |  Generated: {gen_time}  |  Total Qty Issued: {summary.get('total_quantity_issued', 0)}")
    c3.font = font_meta
    c3.alignment = Alignment(horizontal="center", vertical="center")

    ws.row_dimensions[1].height = 24
    ws.row_dimensions[2].height = 20
    ws.row_dimensions[3].height = 18

    # 2. Table Headers
    header_row = 5
    ws.row_dimensions[header_row].height = 26
    for col_idx, hdr in enumerate(headers, start=1):
        cell = ws.cell(row=header_row, column=col_idx, value=hdr)
        cell.font = font_hdr
        cell.fill = fill_hdr
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border_cell

    current_row = header_row + 1

    # 3. Data Rows
    total_qty_col_sum = 0

    if period == 'daily':
        data_list = raw_issues if raw_issues else items
        for idx, row_item in enumerate(data_list, start=1):
            ws.row_dimensions[current_row].height = 20
            is_zebra = (idx % 2 == 0)

            c_idx = ws.cell(row=current_row, column=1, value=idx)
            c_code = ws.cell(row=current_row, column=2, value=row_item.get('item_code') or row_item.get('code'))
            c_name = ws.cell(row=current_row, column=3, value=row_item.get('item_name') or row_item.get('name'))
            c_cat = ws.cell(row=current_row, column=4, value=row_item.get('category'))
            c_unit = ws.cell(row=current_row, column=5, value=row_item.get('unit'))
            
            qty = float(row_item.get('quantity') or row_item.get('total_issued') or 0)
            total_qty_col_sum += qty
            c_qty = ws.cell(row=current_row, column=6, value=qty)
            
            notes = row_item.get('notes') or 'Daily Mess Consumption'
            c_notes = ws.cell(row=current_row, column=7, value=notes)
            c_stock = ws.cell(row=current_row, column=8, value=float(row_item.get('stock_level', 0)))

            c_idx.alignment = Alignment(horizontal="center", vertical="center")
            c_code.alignment = Alignment(horizontal="center", vertical="center")
            c_code.font = font_code
            c_name.alignment = Alignment(horizontal="left", vertical="center")
            c_cat.alignment = Alignment(horizontal="center", vertical="center")
            c_unit.alignment = Alignment(horizontal="center", vertical="center")
            c_qty.alignment = Alignment(horizontal="right", vertical="center")
            c_qty.font = font_bold_cell
            c_qty.number_format = "#,##0.00"
            c_notes.alignment = Alignment(horizontal="left", vertical="center")
            c_stock.alignment = Alignment(horizontal="right", vertical="center")
            c_stock.number_format = "#,##0.00"

            for c in [c_idx, c_code, c_name, c_cat, c_unit, c_qty, c_notes, c_stock]:
                c.border = border_cell
                if is_zebra:
                    c.fill = fill_zebra
            for c in [c_idx, c_name, c_cat, c_unit, c_notes, c_stock]:
                c.font = font_cell

            current_row += 1

    elif period == 'weekly':
        daily_sums = {d.get('date'): 0 for d in dates}
        for idx, it in enumerate(items, start=1):
            ws.row_dimensions[current_row].height = 20
            is_zebra = (idx % 2 == 0)

            c_idx = ws.cell(row=current_row, column=1, value=idx)
            c_code = ws.cell(row=current_row, column=2, value=it.get('code'))
            c_name = ws.cell(row=current_row, column=3, value=it.get('name'))
            c_cat = ws.cell(row=current_row, column=4, value=it.get('category'))
            c_unit = ws.cell(row=current_row, column=5, value=it.get('unit'))

            c_idx.alignment = Alignment(horizontal="center", vertical="center")
            c_code.alignment = Alignment(horizontal="center", vertical="center")
            c_code.font = font_code
            c_name.alignment = Alignment(horizontal="left", vertical="center")
            c_cat.alignment = Alignment(horizontal="center", vertical="center")
            c_unit.alignment = Alignment(horizontal="center", vertical="center")

            c_cells = [c_idx, c_code, c_name, c_cat, c_unit]

            daily_map = it.get('daily_map', {})
            col_ptr = 6
            for d in dates:
                dt_key = d.get('date')
                day_val = float(daily_map.get(dt_key, 0))
                daily_sums[dt_key] += day_val
                cell_d = ws.cell(row=current_row, column=col_ptr, value=day_val if day_val > 0 else "")
                cell_d.alignment = Alignment(horizontal="right", vertical="center")
                if day_val > 0:
                    cell_d.number_format = "#,##0.00"
                    cell_d.font = font_bold_cell
                c_cells.append(cell_d)
                col_ptr += 1

            total_issued = float(it.get('total_issued', 0))
            total_qty_col_sum += total_issued
            c_tot = ws.cell(row=current_row, column=col_ptr, value=total_issued)
            c_tot.alignment = Alignment(horizontal="right", vertical="center")
            c_tot.font = font_bold_cell
            c_tot.number_format = "#,##0.00"
            c_cells.append(c_tot)

            c_stock = ws.cell(row=current_row, column=col_ptr + 1, value=float(it.get('stock_level', 0)))
            c_stock.alignment = Alignment(horizontal="right", vertical="center")
            c_stock.number_format = "#,##0.00"
            c_cells.append(c_stock)

            for c in c_cells:
                c.border = border_cell
                if is_zebra:
                    c.fill = fill_zebra

            current_row += 1

    else: # monthly
        for idx, it in enumerate(items, start=1):
            ws.row_dimensions[current_row].height = 20
            is_zebra = (idx % 2 == 0)

            c_idx = ws.cell(row=current_row, column=1, value=idx)
            c_code = ws.cell(row=current_row, column=2, value=it.get('code'))
            c_name = ws.cell(row=current_row, column=3, value=it.get('name'))
            c_cat = ws.cell(row=current_row, column=4, value=it.get('category'))
            c_unit = ws.cell(row=current_row, column=5, value=it.get('unit'))

            opening = float(it.get('estimated_opening_stock', 0))
            c_open = ws.cell(row=current_row, column=6, value=opening)
            
            tot_issued = float(it.get('total_issued', 0))
            total_qty_col_sum += tot_issued
            c_issued = ws.cell(row=current_row, column=7, value=tot_issued)

            c_close = ws.cell(row=current_row, column=8, value=float(it.get('stock_level', 0)))
            c_events = ws.cell(row=current_row, column=9, value=int(it.get('issue_count', 0)))

            c_idx.alignment = Alignment(horizontal="center", vertical="center")
            c_code.alignment = Alignment(horizontal="center", vertical="center")
            c_code.font = font_code
            c_name.alignment = Alignment(horizontal="left", vertical="center")
            c_cat.alignment = Alignment(horizontal="center", vertical="center")
            c_unit.alignment = Alignment(horizontal="center", vertical="center")
            c_open.alignment = Alignment(horizontal="right", vertical="center")
            c_open.number_format = "#,##0.00"
            c_issued.alignment = Alignment(horizontal="right", vertical="center")
            c_issued.font = font_bold_cell
            c_issued.number_format = "#,##0.00"
            c_close.alignment = Alignment(horizontal="right", vertical="center")
            c_close.number_format = "#,##0.00"
            c_events.alignment = Alignment(horizontal="center", vertical="center")

            for c in [c_idx, c_code, c_name, c_cat, c_unit, c_open, c_issued, c_close, c_events]:
                c.border = border_cell
                if is_zebra:
                    c.fill = fill_zebra

            current_row += 1

    # 4. Total Summary Row
    ws.row_dimensions[current_row].height = 24
    if period == 'daily':
        ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=5)
        c_lbl = ws.cell(row=current_row, column=1, value="TOTAL QUANTITY ISSUED:")
        c_lbl.font = font_total
        c_lbl.alignment = Alignment(horizontal="right", vertical="center")
        
        c_val = ws.cell(row=current_row, column=6, value=total_qty_col_sum)
        c_val.font = font_total
        c_val.number_format = "#,##0.00"
        c_val.alignment = Alignment(horizontal="right", vertical="center")

        for col_i in range(1, total_cols + 1):
            cell = ws.cell(row=current_row, column=col_i)
            cell.border = border_total
            cell.fill = fill_total

    elif period == 'weekly':
        ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=5)
        c_lbl = ws.cell(row=current_row, column=1, value="DAILY TOTALS:")
        c_lbl.font = font_total
        c_lbl.alignment = Alignment(horizontal="right", vertical="center")

        col_ptr = 6
        for d in dates:
            val = daily_sums.get(d.get('date'), 0)
            c_d = ws.cell(row=current_row, column=col_ptr, value=val if val > 0 else "")
            c_d.font = font_total
            c_d.number_format = "#,##0.00"
            c_d.alignment = Alignment(horizontal="right", vertical="center")
            col_ptr += 1

        c_tot = ws.cell(row=current_row, column=col_ptr, value=total_qty_col_sum)
        c_tot.font = font_total
        c_tot.number_format = "#,##0.00"
        c_tot.alignment = Alignment(horizontal="right", vertical="center")

        for col_i in range(1, total_cols + 1):
            cell = ws.cell(row=current_row, column=col_i)
            cell.border = border_total
            cell.fill = fill_total

    else: # monthly
        ws.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=6)
        c_lbl = ws.cell(row=current_row, column=1, value="TOTAL MONTHLY CONSUMPTION:")
        c_lbl.font = font_total
        c_lbl.alignment = Alignment(horizontal="right", vertical="center")

        c_val = ws.cell(row=current_row, column=7, value=total_qty_col_sum)
        c_val.font = font_total
        c_val.number_format = "#,##0.00"
        c_val.alignment = Alignment(horizontal="right", vertical="center")

        for col_i in range(1, total_cols + 1):
            cell = ws.cell(row=current_row, column=col_i)
            cell.border = border_total
            cell.fill = fill_total

    # 5. Signatures Block
    sig_row = current_row + 3
    sig_labels = [
        ("PREPARED BY:", "Mess Sergeant / Ration NCO", 1, 3),
        ("VERIFIED BY:", "Mess Officer / Logistics Officer", 4, 6 if total_cols >= 8 else total_cols - 2),
        ("APPROVED BY:", "Contingent Commander / FPU Commander", 7 if total_cols >= 8 else total_cols - 1, total_cols),
    ]

    for title, role, start_c, end_c in sig_labels:
        if start_c <= total_cols:
            actual_end = min(end_c, total_cols)
            ws.merge_cells(start_row=sig_row, start_column=start_c, end_row=sig_row, end_column=actual_end)
            c = ws.cell(row=sig_row, column=start_c, value=f".......................................................\n{title}\n{role}")
            c.font = Font(name="Calibri", size=9, bold=True, color="334155")
            c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    ws.row_dimensions[sig_row].height = 45

    # 6. Auto-fit column widths
    for col in ws.columns:
        col_letter = get_column_letter(col[0].column)
        max_len = 0
        for cell in col:
            # Skip title and signature rows for width calc
            if cell.row in [1, 2, 3, sig_row]:
                continue
            val_str = str(cell.value or '')
            if len(val_str) > max_len:
                max_len = len(val_str)
        ws.column_dimensions[col_letter].width = max(max_len + 3, 10)

    # Specific standard widths
    ws.column_dimensions['A'].width = 5
    ws.column_dimensions['B'].width = 14
    ws.column_dimensions['C'].width = 28
    ws.column_dimensions['D'].width = 15
    ws.column_dimensions['E'].width = 8

    wb.save(output_path)
    return True

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: generate_rations_report_excel.py <output_xlsx> <payload_json>")
        sys.exit(1)

    out_xlsx = sys.argv[1]
    in_json = sys.argv[2]

    with open(in_json, 'r', encoding='utf-8') as f:
        payload_data = json.load(f)

    build_rations_report_excel(out_xlsx, payload_data)
    print(f"Generated Excel: {out_xlsx}")
