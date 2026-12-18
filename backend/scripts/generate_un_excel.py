#!/usr/bin/env python3
import sys, os, json, datetime
try:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
except ImportError:
    print(json.dumps({"error": "openpyxl is required"}))
    sys.exit(1)

def build_excel(output_path, items_data, issues_data=None, cycles_data=None):
    if not isinstance(issues_data, dict):
        issues_data = {}

    if not cycles_data or not isinstance(cycles_data, list):
        cycles_data = [{
            'delivery_note_no': 'P0626-0000007942',
            'delivery_date': '2026-11-16',
            'meal_period': '6',
            'initial_stocks': {}
        }]

    # Sort items strictly by numeric UNRS Code in ascending order
    def get_sort_key(it):
        code = str(it.get('unrs_code', '')).strip()
        return (int(code) if code.isdigit() else 999999, code)
    items_data = sorted(items_data, key=get_sort_key)

    wb = openpyxl.Workbook()
    # Sheet 1: Rations Matrix
    ws1 = wb.active
    ws1.title = "Sheet1"

    # Sheet 2: Not Needed Items
    ws2 = wb.create_sheet(title="Sheet2")

    # Fonts and styles
    font_header = Font(name="Calibri", size=9, bold=True)
    font_code = Font(name="Calibri", size=9, bold=True, color="002060")
    font_bf = Font(name="Calibri", size=10, bold=True, color="2E4053")
    font_stock = Font(name="Calibri", size=10, bold=True)
    font_total_stk = Font(name="Calibri", size=10, bold=True, color="1F497D")
    font_date = Font(name="Calibri", size=9)
    font_bal = Font(name="Calibri", size=10, bold=True, color="006100")
    font_last_bal_lbl = Font(name="Calibri", size=11, bold=True, color="5A3D00")
    font_last_bal = Font(name="Calibri", size=11, bold=True, color="000000")

    fill_header_main = PatternFill(start_color="D9E1F2", end_color="D9E1F2", fill_type="solid")
    fill_bf = PatternFill(start_color="EAEEF3", end_color="EAEEF3", fill_type="solid")
    fill_stock = PatternFill(start_color="FFF2CC", end_color="FFF2CC", fill_type="solid")
    fill_total_stk = PatternFill(start_color="DDEBF7", end_color="DDEBF7", fill_type="solid")
    fill_bal = PatternFill(start_color="C6EFCE", end_color="C6EFCE", fill_type="solid")
    fill_last_bal_lbl = PatternFill(start_color="FFD966", end_color="FFD966", fill_type="solid")
    fill_last_bal = PatternFill(start_color="FFF2CC", end_color="FFF2CC", fill_type="solid")

    thin_border = Border(
        left=Side(style='thin', color='D9D9D9'),
        right=Side(style='thin', color='D9D9D9'),
        top=Side(style='thin', color='D9D9D9'),
        bottom=Side(style='thin', color='D9D9D9')
    )

    border_last_bal = Border(
        left=Side(style='thin', color='B2B2B2'),
        right=Side(style='thin', color='B2B2B2'),
        top=Side(style='medium', color='7F6000'),
        bottom=Side(style='double', color='7F6000')
    )

    align_center = Alignment(horizontal="center", vertical="center", wrap_text=True)
    align_left = Alignment(horizontal="left", vertical="center", wrap_text=True)
    align_right = Alignment(horizontal="right", vertical="center")

    ws1.column_dimensions['A'].width = 28

    font_cycle_banner = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
    fill_cycle_banner = PatternFill(start_color="0F4C81", end_color="0F4C81", fill_type="solid")

    def write_table_headers(start_row, set_widths=False):
        """Write Material Description, UNRS Code, and UOM header block starting at start_row."""
        desc_row = start_row
        c_lbl_desc = ws1.cell(row=desc_row, column=1, value="Material Description")
        c_lbl_desc.font = font_header
        c_lbl_desc.fill = fill_header_main
        c_lbl_desc.alignment = align_left
        c_lbl_desc.border = thin_border

        c_lbl_code = ws1.cell(row=desc_row + 1, column=1, value="UNRS Code")
        c_lbl_code.font = font_header
        c_lbl_code.fill = fill_header_main
        c_lbl_code.alignment = align_left
        c_lbl_code.border = thin_border

        c_lbl_uom = ws1.cell(row=desc_row + 2, column=1, value="Unit of Measure (UOM)")
        c_lbl_uom.font = font_header
        c_lbl_uom.fill = fill_header_main
        c_lbl_uom.alignment = align_left
        c_lbl_uom.border = thin_border

        col_idx = 2
        for item in items_data:
            raw_name = str(item.get('name', '')).strip()
            code_val = str(item.get('unrs_code', '')).strip()
            uom_val = str(item.get('unit', '')).strip().upper()
            if any(char.isdigit() for char in uom_val) or not uom_val:
                uom_val = "EA" if code_val == "1129" else "KG"

            name_clean = raw_name
            for u in ["(EACH)", "(EA)", "(KG)", "(L)", "(LTR)", "(TIN)", "(CAN)", "(PKT)", "(BTL)", "(G)", "(ML)"]:
                if name_clean.upper().endswith(u):
                    name_clean = name_clean[:-len(u)].strip()
                    break

            name_with_unit = f"{name_clean} ({uom_val})"

            c1 = ws1.cell(row=desc_row, column=col_idx, value=name_with_unit)
            c1.font = font_header
            c1.fill = fill_header_main
            c1.alignment = align_center
            c1.border = thin_border
            if set_widths:
                col_letter = get_column_letter(col_idx)
                ws1.column_dimensions[col_letter].width = max(14, min(35, len(name_with_unit) // 2 + 5))

            c2 = ws1.cell(row=desc_row + 1, column=col_idx, value=code_val)
            c2.font = font_code
            c2.fill = fill_header_main
            c2.alignment = align_center
            c2.border = thin_border

            c3 = ws1.cell(row=desc_row + 2, column=col_idx, value=uom_val)
            c3.font = font_code
            c3.fill = fill_header_main
            c3.alignment = align_center
            c3.border = thin_border

            col_idx += 1

        return start_row + 3

    def write_cycle_banner(row_num, title_text):
        """Write a prominent Delivery Note banner row spanning across all item columns."""
        c_title = ws1.cell(row=row_num, column=1, value=title_text)
        c_title.font = font_cycle_banner
        c_title.fill = fill_cycle_banner
        c_title.alignment = align_left
        c_title.border = thin_border
        ws1.row_dimensions[row_num].height = 22
        for c_i in range(2, len(items_data) + 2):
            cb = ws1.cell(row=row_num, column=c_i)
            cb.fill = fill_cycle_banner
            cb.border = thin_border

    curr_row = 1
    is_multi_cycle = len(cycles_data) > 1
    if not is_multi_cycle:
        curr_row = write_table_headers(curr_row, set_widths=True)

    previous_balance_rows = []
    last_end_dt = None

    for cycle_idx, cycle in enumerate(cycles_data):
        deliv_date_str = str(cycle.get('delivery_date', '2026-11-16')).strip()
        init_stocks = cycle.get('initial_stocks', {})
        if not isinstance(init_stocks, dict):
            init_stocks = {}

        if cycle_idx == 0:
            try:
                base_dt = datetime.datetime.strptime(deliv_date_str[:10], "%Y-%m-%d")
            except:
                base_dt = datetime.datetime.strptime("2026-11-16", "%Y-%m-%d")
        else:
            base_dt = last_end_dt + datetime.timedelta(days=1)
            if deliv_date_str:
                try:
                    parsed_dt = datetime.datetime.strptime(deliv_date_str[:10], "%Y-%m-%d")
                    if parsed_dt > last_end_dt:
                        base_dt = parsed_dt
                except:
                    pass

        cycle_dates = []
        if 'dates' in cycle and isinstance(cycle['dates'], list) and len(cycle['dates']) > 0:
            cycle_dates = [str(d).replace('-', '.') for d in cycle['dates']]
            try:
                last_end_dt = datetime.datetime.strptime(cycle_dates[-1][:10], "%Y.%m.%d")
            except:
                last_end_dt = base_dt + datetime.timedelta(days=len(cycle_dates) - 1)
        else:
            for d_i in range(14):
                dt = base_dt + datetime.timedelta(days=d_i)
                cycle_dates.append(dt.strftime("%Y.%m.%d"))
            last_end_dt = base_dt + datetime.timedelta(days=13)

        if is_multi_cycle:
            if cycle_idx > 0:
                ws1.row_dimensions[curr_row].height = 14
                curr_row += 1
            note_lbl = str(cycle.get('delivery_note_no', f'Cycle {cycle_idx + 1}')).strip()
            period_span = f"{cycle_dates[0]} - {cycle_dates[-1]}" if cycle_dates else deliv_date_str
            write_cycle_banner(curr_row, f"TABLE {cycle_idx + 1} — DELIVERY NOTE: {note_lbl} ({period_span})")
            curr_row += 1
            curr_row = write_table_headers(curr_row, set_widths=(cycle_idx == 0))

        # 1. Row: Balance Brought Forward (B/F) (කලින් එකෙන් ඉදිරියට ආ තොගය)
        bf_row = curr_row
        c_lbl_bf = ws1.cell(row=bf_row, column=1, value="Balance Brought Forward (B/F)")
        c_lbl_bf.font = font_bf
        c_lbl_bf.fill = fill_bf
        c_lbl_bf.alignment = align_left
        c_lbl_bf.border = thin_border

        col_idx = 2
        for item in items_data:
            item_id = str(item.get('id', ''))
            c = ws1.cell(row=bf_row, column=col_idx)
            if cycle_idx > 0 and cycle.get('link_prev_bf', True) and len(previous_balance_rows) > (cycle_idx - 1):
                prev_bal_row = previous_balance_rows[cycle_idx - 1]
                col_letter = get_column_letter(col_idx)
                c.value = f"={col_letter}{prev_bal_row}"
            else:
                bf_stocks = cycle.get('bf_stocks', {})
                if not isinstance(bf_stocks, dict):
                    bf_stocks = {}
                bf_val = float(bf_stocks.get(item_id, 0.0))
                c.value = bf_val

            c.font = font_bf
            c.fill = fill_bf
            c.alignment = align_right
            c.border = thin_border
            c.number_format = '#,##0.00'
            col_idx += 1
        curr_row += 1

        # 2. Row: Initial Stock (Current Delivery Note / Received)
        stock_row = curr_row
        c_lbl_stk = ws1.cell(row=stock_row, column=1, value="Initial Stock")
        c_lbl_stk.font = font_header
        c_lbl_stk.fill = fill_stock
        c_lbl_stk.alignment = align_left
        c_lbl_stk.border = thin_border

        col_idx = 2
        for item in items_data:
            item_id = str(item.get('id', ''))
            if item_id in init_stocks:
                stk_val = float(init_stocks[item_id])
            elif cycle_idx == 0 and not cycle.get('bf_stocks'):
                stk_val = float(item.get('stock_level', 0.0))
            else:
                stk_val = 0.0

            c = ws1.cell(row=stock_row, column=col_idx, value=stk_val)
            c.font = font_stock
            c.fill = fill_stock
            c.alignment = align_right
            c.border = thin_border
            c.number_format = '#,##0.00'
            col_idx += 1
        curr_row += 1

        # 3. Row: Total Stock (Balance Brought Forward + Initial Stock)
        total_stk_row = curr_row
        c_lbl_tot_stk = ws1.cell(row=total_stk_row, column=1, value="Total Stock")
        c_lbl_tot_stk.font = font_total_stk
        c_lbl_tot_stk.fill = fill_total_stk
        c_lbl_tot_stk.alignment = align_left
        c_lbl_tot_stk.border = thin_border

        col_idx = 2
        for item in items_data:
            col_letter = get_column_letter(col_idx)
            c_tot_stk = ws1.cell(row=total_stk_row, column=col_idx)
            # Formula: Balance Brought Forward + Initial Stock
            c_tot_stk.value = f"=({col_letter}{bf_row}+{col_letter}{stock_row})"
            c_tot_stk.font = font_total_stk
            c_tot_stk.fill = fill_total_stk
            c_tot_stk.alignment = align_right
            c_tot_stk.border = thin_border
            c_tot_stk.number_format = '#,##0.00'
            col_idx += 1
        curr_row += 1

        # 14 Dates
        date_start_row = curr_row
        for d_idx, d_str in enumerate(cycle_dates):
            r_num = curr_row
            c_lbl_d = ws1.cell(row=r_num, column=1, value=d_str)
            c_lbl_d.font = font_date
            c_lbl_d.alignment = align_center
            c_lbl_d.border = thin_border

            col_idx = 2
            for item in items_data:
                item_id = str(item.get('id', ''))
                item_issues = issues_data.get(item_id, {}) if isinstance(issues_data, dict) else {}
                if not isinstance(item_issues, dict):
                    item_issues = {}
                iss_qty = float(item_issues.get(d_str, 0.0))

                c_date = ws1.cell(row=r_num, column=col_idx)
                if iss_qty > 0:
                    c_date.value = iss_qty
                    c_date.font = font_date
                    c_date.alignment = align_right
                    c_date.number_format = '#,##0.00'
                c_date.border = thin_border
                col_idx += 1
            curr_row += 1
        date_end_row = curr_row - 1

        # Total Consumption
        tot_row = curr_row
        c_lbl_tot = ws1.cell(row=tot_row, column=1, value="Total Consumption")
        c_lbl_tot.font = font_header
        c_lbl_tot.fill = fill_header_main
        c_lbl_tot.alignment = align_left
        c_lbl_tot.border = thin_border

        col_idx = 2
        for item in items_data:
            col_letter = get_column_letter(col_idx)
            c14 = ws1.cell(row=tot_row, column=col_idx)
            c14.value = f"=SUM({col_letter}{date_start_row}:{col_letter}{date_end_row})"
            c14.font = font_header
            c14.alignment = align_right
            c14.border = thin_border
            c14.number_format = '#,##0.00'
            col_idx += 1
        curr_row += 1

        # Closing Balance
        bal_row = curr_row
        is_last_cycle = (cycle_idx == len(cycles_data) - 1)

        c_lbl_bal = ws1.cell(row=bal_row, column=1)
        if is_last_cycle:
            c_lbl_bal.value = "FINAL CLOSING BALANCE"
            c_lbl_bal.font = font_last_bal_lbl
            c_lbl_bal.fill = fill_last_bal_lbl
            c_lbl_bal.border = border_last_bal
            ws1.row_dimensions[bal_row].height = 24
        else:
            c_lbl_bal.value = "Closing Balance"
            c_lbl_bal.font = font_header
            c_lbl_bal.fill = fill_bal
            c_lbl_bal.border = thin_border

        c_lbl_bal.alignment = align_left

        col_idx = 2
        for item in items_data:
            col_letter = get_column_letter(col_idx)
            c15 = ws1.cell(row=bal_row, column=col_idx)
            # Closing Balance = Total Stock - Total Consumption!
            c15.value = f"=({col_letter}{total_stk_row}-{col_letter}{tot_row})"

            if is_last_cycle:
                c15.font = font_last_bal
                c15.fill = fill_last_bal
                c15.border = border_last_bal
            else:
                c15.font = font_bal
                c15.fill = fill_bal
                c15.border = thin_border

            c15.alignment = align_right
            c15.number_format = '#,##0.00'
            col_idx += 1

        previous_balance_rows.append(bal_row)
        curr_row += 1

    ws1.freeze_panes = 'B5' if is_multi_cycle else 'B4'

    # Sheet 2: Not Needed Items
    ws2.cell(row=1, column=1, value="S/N").font = font_header
    ws2.cell(row=1, column=2, value="UNRS Code").font = font_header
    ws2.cell(row=1, column=3, value="Material Description").font = font_header
    ws2.cell(row=1, column=4, value="UOM").font = font_header

    ws2.column_dimensions['A'].width = 8
    ws2.column_dimensions['B'].width = 15
    ws2.column_dimensions['C'].width = 40
    ws2.column_dimensions['D'].width = 12

    for c_i in range(1, 5):
        c = ws2.cell(row=1, column=c_i)
        c.fill = fill_header_main
        c.border = thin_border
        c.alignment = align_center

    not_needed_items = [it for it in items_data if not it.get('is_needed', 1)]
    for sn, nn in enumerate(not_needed_items, start=1):
        r_i = sn + 1
        c_sn = ws2.cell(row=r_i, column=1, value=sn)
        c_sn.alignment = align_center
        c_sn.border = thin_border

        code_display = str(nn['unrs_code']).strip()
        c_u = ws2.cell(row=r_i, column=2, value=code_display)
        c_u.alignment = align_center
        c_u.border = thin_border

        c_n = ws2.cell(row=r_i, column=3, value=nn['name'])
        c_n.alignment = align_left
        c_n.border = thin_border

        c_uom = ws2.cell(row=r_i, column=4, value=str(nn.get('unit', '')).strip().upper() or 'KG')
        c_uom.alignment = align_center
        c_uom.border = thin_border

    wb.save(output_path)
    print(json.dumps({"status": "success", "file": output_path, "cycles": len(cycles_data), "columns": len(items_data)}))

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: generate_un_excel.py <output_path> <input_json_path>"}))
        sys.exit(1)

    out_path = sys.argv[1]
    in_json = sys.argv[2]

    with open(in_json, 'r', encoding='utf-8') as f:
        payload = json.load(f)

    items = payload.get('items', [])
    issues = payload.get('issues', {})
    cycles = payload.get('cycles', None)

    build_excel(out_path, items, issues, cycles)
