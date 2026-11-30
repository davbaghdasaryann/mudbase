#!/usr/bin/env python3
"""
Stdin: DOCX bytes  Stdout: fixed DOCX bytes
Fixes html-to-docx rowspan bug:
 1. Removes entire <w:tc> cells containing gridSpan val="0" (phantom cells)
 2. Pads rows that are now shorter than their table grid with filler cells
"""
import sys, io, zipfile, re

FILLER = ('<w:tc><w:tcPr>'
          '<w:tcBorders>'
          '<w:top w:val="single" w:sz="1" w:space="0" w:color="000000"/>'
          '<w:bottom w:val="single" w:sz="1" w:space="0" w:color="000000"/>'
          '<w:left w:val="single" w:sz="1" w:space="0" w:color="000000"/>'
          '<w:right w:val="single" w:sz="1" w:space="0" w:color="000000"/>'
          '</w:tcBorders></w:tcPr>'
          '<w:p><w:pPr><w:spacing w:lineRule="auto"/></w:pPr>'
          '<w:r><w:rPr/></w:r></w:p></w:tc>')

def row_total(row_xml):
    spans = [int(m) for m in re.findall(r'<w:gridSpan w:val="(\d+)"', row_xml)]
    cells = row_xml.count('<w:tc>')
    return sum(spans) + (cells - len(spans))

data = sys.stdin.buffer.read()
zin = zipfile.ZipFile(io.BytesIO(data))
out_buf = io.BytesIO()
zout = zipfile.ZipFile(out_buf, 'w', zipfile.ZIP_DEFLATED)

for item in zin.infolist():
    content = zin.read(item.filename)
    if item.filename == 'word/document.xml':
        xml = content.decode('utf-8')

        # Step 1: Remove phantom <w:tc> cells (those containing gridSpan=0)
        xml = re.sub(
            r'<w:tc>(?:(?!<w:tc>).)*?<w:gridSpan w:val="0"\s*/>.*?</w:tc>',
            '', xml, flags=re.DOTALL)

        # Step 2: Pad short rows within each table to match the table's grid
        def fix_table(m):
            tbl = m.group(0)
            grid_m = re.search(r'<w:tblGrid>(.*?)</w:tblGrid>', tbl, re.DOTALL)
            if not grid_m:
                return tbl
            grid_cols = grid_m.group(0).count('<w:gridCol')
            def fix_row(rm):
                row = rm.group(0)
                total = row_total(row)
                if total < grid_cols:
                    missing = grid_cols - total
                    insert = row.rfind('</w:tr>')
                    row = row[:insert] + FILLER * missing + row[insert:]
                return row
            return re.sub(r'<w:tr[ >].*?</w:tr>', fix_row, tbl, flags=re.DOTALL)

        xml = re.sub(r'<w:tbl>.*?</w:tbl>', fix_table, xml, flags=re.DOTALL)
        content = xml.encode('utf-8')
    zout.writestr(item, content)

zin.close()
zout.close()
sys.stdout.buffer.write(out_buf.getvalue())
