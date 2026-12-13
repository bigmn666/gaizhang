import sys
from pyhanko.sign import signers
from pyhanko.pdf_utils.incremental_writer import IncrementalPdfFileWriter
from pyhanko.sign.signers import PdfSignatureMetadata

in_pdf = sys.argv[1]
out_pdf = sys.argv[2]
pfx_path = sys.argv[3]
pfx_pw = sys.argv[4]

signer = signers.SimpleSigner.load_pkcs12(
    pfx_file=pfx_path,
    passphrase=pfx_pw.encode("utf-8")
)

with open(in_pdf, "rb") as f:
    w = IncrementalPdfFileWriter(f)
    meta = PdfSignatureMetadata(field_name="Signature1")
    result_buf = signers.sign_pdf(w, meta, signer=signer)

with open(out_pdf, "wb") as f_out:
    f_out.write(result_buf.getvalue())
print("签名完成")
