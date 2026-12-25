import json
import sys
from datetime import datetime, timedelta
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer


def format_date_dots(date_str):
    return date_str.replace('-', '.')


def build_date_list(start_str, end_str):
    start_dt = datetime.strptime(start_str, '%Y-%m-%d')
    end_dt = datetime.strptime(end_str, '%Y-%m-%d')
    if end_dt < start_dt:
        end_dt = start_dt
    dates = []
    cur = start_dt
    # Cap at 7 days so columns fit cleanly on landscape A4
    while cur <= end_dt and len(dates) < 7:
        dates.append(cur.strftime('%Y.%m.%d'))
        cur += timedelta(days=1)
    return dates


def generate_pdf(output_path, data):
    source = data.get('source', 'sl').lower()
    start_date = data.get('start_date', datetime.now().strftime('%Y-%m-%d'))
    end_date = data.get('end_date', start_date)
    items = data.get('items', [])

    dates = build_date_list(start_date, end_date)
    start_dt = datetime.strptime(start_date, '%Y-%m-%d')
    prev_date_str = (start_dt - timedelta(days=1)).strftime('%Y.%m.%d')

    doc = SimpleDocTemplate(
        output_path,
        pagesize=landscape(A4),
        leftMargin=10 * mm,
        rightMargin=10 * mm,
        topMargin=10 * mm,
        bottomMargin=10 * mm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontSize=13,
        leading=16,
        spaceAfter=2 * mm,
        textColor=colors.HexColor('#111827'),
    )
    subtitle_style = ParagraphStyle(
        'SubtitleStyle',
        parent=styles['Normal'],
        fontSize=9,
        leading=12,
        spaceAfter=4 * mm,
        textColor=colors.HexColor('#4B5563'),
    )
    cell_style = ParagraphStyle(
        'CellStyle',
        parent=styles['Normal'],
        fontSize=7.5,
        leading=9.5,
    )
    header_cell_style = ParagraphStyle(
        'HeaderCellStyle',
        parent=styles['Normal'],
        fontSize=7.5,
        leading=9.5,
        textColor=colors.white,
        alignment=1,
    )

    if source == 'un':
        title_text = f"UN FOOD RATIONS - DAILY ISSUE SHEET ({format_date_dots(start_date)} TO {format_date_dots(end_date)})"
        accent_color = colors.HexColor('#0369A1')
        header_bg = colors.HexColor('#0C4A6E')
    else:
        title_text = f"SRI LANKA RATIONS - DAILY ISSUE SHEET ({format_date_dots(start_date)} TO {format_date_dots(end_date)})"
        accent_color = colors.HexColor('#B45309')
        header_bg = colors.HexColor('#78350F')

    elements = [
        Paragraph(title_text, title_style),
        Paragraph(
            f"In-Stock Items Only ({len(items)} items) | Opening Stock as of {prev_date_str} Closing | Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}",
            subtitle_style,
        ),
    ]

    # Columns: #, Code/Cat, Item Name, Unit, Opening Stock, [Date 1..N], Closing Stock
    num_dates = len(dates)
    headers = [
        Paragraph('<b>#</b>', header_cell_style),
        Paragraph('<b>Category</b>', header_cell_style),
        Paragraph('<b>Item Name</b>', header_cell_style),
        Paragraph('<b>Unit</b>', header_cell_style),
        Paragraph(f'<b>Stock<br/>({prev_date_str})</b>', header_cell_style),
    ]
    for d in dates:
        headers.append(Paragraph(f'<b>Issue<br/>{d}</b>', header_cell_style))
    headers.append(Paragraph('<b>Closing<br/>Stock</b>', header_cell_style))

    table_data = [headers]

    for idx, item in enumerate(items, start=1):
        name = str(item.get('name', ''))
        cat = str(item.get('category', '') or '-')
        unit = str(item.get('unit', '') or 'KG')
        stock = float(item.get('stock_level', 0) or 0)
        stock_str = f"{stock:.2f}".rstrip('0').rstrip('.') if '.' in f"{stock:.2f}" else str(stock)
        if stock_str == '':
            stock_str = '0'

        row = [
            Paragraph(str(idx), cell_style),
            Paragraph(cat, cell_style),
            Paragraph(name, cell_style),
            Paragraph(unit, cell_style),
            Paragraph(f"<b>{stock_str}</b>", cell_style),
        ]
        for _ in dates:
            row.append(Paragraph('', cell_style))
        row.append(Paragraph('', cell_style))
        table_data.append(row)

    # Available width on landscape A4: 297mm - 20mm = 277mm
    fixed_widths = [9 * mm, 28 * mm, 76 * mm, 16 * mm, 22 * mm]
    closing_width = 22 * mm
    remaining = 277 * mm - sum(fixed_widths) - closing_width
    date_col_width = remaining / max(1, num_dates)
    col_widths = fixed_widths + [date_col_width] * num_dates + [closing_width]

    table = Table(table_data, colWidths=col_widths, repeatRows=1)
    style_cmds = [
        ('BACKGROUND', (0, 0), (-1, 0), header_bg),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#CBD5E1')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F8FAFC')]),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ('LEFTPADDING', (0, 0), (-1, -1), 4),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ('ALIGN', (0, 1), (0, -1), 'CENTER'),
        ('ALIGN', (3, 1), (4, -1), 'CENTER'),
    ]
    table.setStyle(TableStyle(style_cmds))
    elements.append(table)

    doc.build(elements)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: generate_issue_sheet_pdf.py <output_pdf> <input_json>")
        sys.exit(1)
    out_pdf = sys.argv[1]
    in_json = sys.argv[2]
    with open(in_json, 'r', encoding='utf-8') as f:
        payload = json.load(f)
    generate_pdf(out_pdf, payload)
