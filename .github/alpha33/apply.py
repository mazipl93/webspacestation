import base64,zlib,hashlib,struct,pathlib
u=pathlib.Path('WSS-Observatory-3.0-alpha.33-unsigned.apk').read_bytes()
assert hashlib.sha256(u).hexdigest()=='5fa867584b49d555f0525f2a388aade34410e9b5ee626de103656273d27b30aa'
patch=zlib.decompress(base64.b64decode(pathlib.Path("headers.b64").read_bytes()))
pos=0
s=bytearray()
while pos<len(patch):
    n,x,count=struct.unpack_from('<III',patch,pos)
    pos+=12
    s.extend(patch[pos:pos+n])
    s.extend(u[x:x+count])
    pos+=n
assert hashlib.sha256(s).hexdigest()=='8a6868f5608816fa3b9c20fe6e142dd8ee988ce1dad006f1439e3ea4dc4ca591'
pathlib.Path('WSS-Observatory-3.0-alpha.33.apk').write_bytes(s)
