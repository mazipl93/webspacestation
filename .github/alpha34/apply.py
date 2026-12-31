import base64,zlib,hashlib,struct,pathlib
u=pathlib.Path('WSS-Observatory-3.0-alpha.34-unsigned.apk').read_bytes()
assert hashlib.sha256(u).hexdigest()=='9d18a39f7e4019e4bb7c4a6ecc139d1d2ce830423db5b6f867644f1c1c7ba2a1'
patch=zlib.decompress(base64.b64decode(pathlib.Path("headers.b64").read_bytes()))
pos=0
s=bytearray()
while pos<len(patch):
    n,x,count=struct.unpack_from('<III',patch,pos)
    pos+=12
    s.extend(patch[pos:pos+n])
    s.extend(u[x:x+count])
    pos+=n
assert hashlib.sha256(s).hexdigest()=='14bbe75b7524bab7673a164eba9f2d4d2bfcee86cbabe87d7ee7c03d980f1298'
pathlib.Path('WSS-Observatory-3.0-alpha.34.apk').write_bytes(s)

