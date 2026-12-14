import tempfile,unittest
from pathlib import Path
from portal_snapshot_store import release_manifest,activate,lookup
A="/aktualnosci/test";B="/atlas/gwiazdy/test";C="/aktualnosci/nowy"
class Snapshot(unittest.TestCase):
 def test_lifecycle(self):
  with tempfile.TemporaryDirectory() as root:
   release_manifest(root,"v1",[(A,"r1",b"old"),(B,"r1",b"atlas")]);activate(root,"v1")
   self.assertEqual(lookup(root,A),b"old")
   release_manifest(root,"v2",[(A,"r2",b"new"),(C,"r1",b"added")])
   self.assertEqual(lookup(root,A),b"old") # staging is invisible
   activate(root,"v2")
   self.assertEqual(lookup(root,A),b"new");self.assertIsNone(lookup(root,B));self.assertEqual(lookup(root,C),b"added")
   activate(root,"v1");self.assertEqual(lookup(root,B),b"atlas");self.assertIsNone(lookup(root,C))
 def test_failed_release_does_not_replace_active(self):
  with tempfile.TemporaryDirectory() as root:
   release_manifest(root,"v1",[(A,"r1",b"ok")]);activate(root,"v1")
   for rows in [[("/admin","r1",b"bad")],[(A,"r1",b"x"),(A,"r2",b"y")]]:
    with self.assertRaises(ValueError):release_manifest(root,"v2",rows)
   p=release_manifest(root,"v3",[(A,"r2",b"new")]);next(p.glob("*.html")).write_bytes(b"corrupt")
   with self.assertRaises(ValueError):activate(root,"v3")
   self.assertEqual(lookup(root,A),b"ok")
if __name__=="__main__":unittest.main()
