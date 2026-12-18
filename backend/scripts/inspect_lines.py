import pdfplumber, re

pdf_path = 'c:/Users/msi/Desktop/Haiti Syston/4500183660_261115_150219.pdf'
with pdfplumber.open(pdf_path) as pdf:
    lines = pdf.pages[0].extract_text().split('\n')

for l in lines[:10]:
    print(repr(l))
