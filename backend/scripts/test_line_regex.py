import pdfplumber, re, json

pdf_path = 'c:/Users/msi/Desktop/Haiti Syston/4500183660_261115_150219.pdf'
with pdfplumber.open(pdf_path) as pdf:
    lines = pdf.pages[0].extract_text().split('\n')

meta = {
    'unit_name': '',
    'delivery_note_no': '',
    'delivery_location': '',
    'delivery_date': '',
    'meal_period': '',
    'mode_of_delivery': '',
    'meal_week': '',
    'feeding_strength': 90,
    'order_no': '',
    'service_request_no': '',
    'sales_order_no': '',
    'contract_no': ''
}

for l in lines[:15]:
    if 'UNIT NAME:' in l:
        m = re.search(r'UNIT NAME:\s*(.*?)(?:\s+DELIVERY NOTE NO:|$)', l)
        if m: meta['unit_name'] = m.group(1).strip()
        m = re.search(r'DELIVERY NOTE NO:\s*([A-Za-z0-9\-]+)', l)
        if m: meta['delivery_note_no'] = m.group(1).strip()
    if 'DELIVERY LOCATION:' in l:
        m = re.search(r'DELIVERY LOCATION:\s*(.*?)(?:\s+DELIVERY DATE:|$)', l)
        if m: meta['delivery_location'] = m.group(1).strip()
        m = re.search(r'DELIVERY DATE:\s*([0-9]{1,2}\s+[A-Za-z]{3}\s+[0-9]{4})', l)
        if m: meta['delivery_date'] = m.group(1).strip()
    if 'MEAL PERIOD:' in l:
        m = re.search(r'MEAL PERIOD:\s*(.*?)(?:\s+MODE OF DELIVERY:|$)', l)
        if m: meta['meal_period'] = m.group(1).strip()
        m = re.search(r'MODE OF DELIVERY:\s*(.*?)$', l)
        if m: meta['mode_of_delivery'] = m.group(1).strip()
    if 'MEAL WEEK:' in l:
        m = re.search(r'MEAL WEEK:\s*(.*?)(?:\s+FEEDING STRENGTH:|$)', l)
        if m: meta['meal_week'] = m.group(1).strip()
        m = re.search(r'FEEDING STRENGTH:\s*([0-9]+)', l)
        if m: meta['feeding_strength'] = int(m.group(1).strip())
    if 'FINAL FOOD ORDER NO:' in l:
        m = re.search(r'FINAL FOOD ORDER NO:\s*([A-Za-z0-9\-]+)', l)
        if m: meta['order_no'] = m.group(1).strip()
        m = re.search(r'SERVICE REQUEST NO:\s*(.*?)$', l)
        if m: meta['service_request_no'] = m.group(1).strip()
    if 'SALES ORDER NO:' in l:
        m = re.search(r'SALES ORDER NO:\s*([A-Za-z0-9\-]+)', l)
        if m: meta['sales_order_no'] = m.group(1).strip()
        m = re.search(r'UN CONTRACT NO:\s*([A-Za-z0-9\/\-]+)', l)
        if m: meta['contract_no'] = m.group(1).strip()

print(json.dumps(meta, indent=2))
