import pdfplumber, re, json

pdf_path = 'c:/Users/msi/Desktop/Haiti Syston/4500183660_261115_150219.pdf'
with pdfplumber.open(pdf_path) as pdf:
    text = pdf.pages[0].extract_text()

meta = {}
# Unit Name & Delivery Note No
m = re.search(r'UNIT NAME:\s*([^\n]+?)(?:\s+DELIVERY NOTE NO:|\n|$)', text)
if m: meta['unit_name'] = m.group(1).strip()
m = re.search(r'DELIVERY NOTE NO:\s*([A-Za-z0-9\-]+)', text)
if m: meta['delivery_note_no'] = m.group(1).strip()

# Location & Delivery Date
m = re.search(r'DELIVERY LOCATION:\s*([^\n]+?)(?:\s+DELIVERY DATE:|\n|$)', text)
if m: meta['delivery_location'] = m.group(1).strip()
m = re.search(r'DELIVERY DATE:\s*([0-9]{1,2}\s+[A-Za-z]{3}\s+[0-9]{4})', text)
if m: meta['delivery_date'] = m.group(1).strip()

# Meal Period & Mode of Delivery
m = re.search(r'MEAL PERIOD:\s*([^\n]+?)(?:\s+MODE OF DELIVERY:|\n|$)', text)
if m: meta['meal_period'] = m.group(1).strip()
m = re.search(r'MODE OF DELIVERY:\s*([^\n]+?)(?:\s+FEEDING STRENGTH:|\n|$)', text)
if m: meta['mode_of_delivery'] = m.group(1).strip()

# Meal Week & Feeding Strength
m = re.search(r'MEAL WEEK:\s*([^\n]+?)(?:\s+FEEDING STRENGTH:|\n|$)', text)
if m: meta['meal_week'] = m.group(1).strip()
m = re.search(r'FEEDING STRENGTH:\s*([0-9]+)', text)
if m: meta['feeding_strength'] = int(m.group(1).strip())

# Final Food Order No & Service Request No
m = re.search(r'FINAL FOOD ORDER NO:\s*([A-Za-z0-9\-]+)', text)
if m: meta['order_no'] = m.group(1).strip()
m = re.search(r'SERVICE REQUEST NO:\s*([^\n]*)', text)
if m: meta['service_request_no'] = m.group(1).strip()

# Sales Order No & UN Contract No
m = re.search(r'SALES ORDER NO:\s*([A-Za-z0-9\-]+)', text)
if m: meta['sales_order_no'] = m.group(1).strip()
m = re.search(r'UN CONTRACT NO:\s*([A-Za-z0-9\/\-]+)', text)
if m: meta['contract_no'] = m.group(1).strip()

print(json.dumps(meta, indent=2))
