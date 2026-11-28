import sys, json
from pypdf import PdfReader

r = PdfReader(sys.argv[1])
dests = {}
for name, d in r.named_destinations.items():
    try:
        dests[str(name).lstrip('/')] = r.get_destination_page_number(d) + 1
    except Exception:
        pass
# fallback: link annotations with explicit /Dest arrays are not needed for Chrome output
# blank：正文层没有任何文字的页（封二、break-before: left 自动补出的封三），overlay 据此铺环衬、去页码
blank = [i + 1 for i, pg in enumerate(r.pages) if not (pg.extract_text() or '').strip()]
print(json.dumps({'pages': len(r.pages), 'dests': dests, 'blank': blank}, ensure_ascii=False))
