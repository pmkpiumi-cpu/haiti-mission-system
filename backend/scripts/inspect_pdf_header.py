import pdfplumber, json

pdf_path = 'c:/Users/msi/Desktop/Haiti Syston/4500183660_261115_150219.pdf'
with pdfplumber.open(pdf_path) as pdf:
    text = pdf.pages[0].extract_text()
    print("=== PAGE 1 TEXT ===")
    lines = text.split('\n')
    for l in lines[:25]:
        print(l)
