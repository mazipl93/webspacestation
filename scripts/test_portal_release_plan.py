import unittest
from portal_release_plan import plan_release
A="/aktualnosci/test";B="/atlas/gwiazdy/test";C="/aktualnosci/nowy";D="/atlas/galaktyki/test"
class ReleasePlan(unittest.TestCase):
 def plan(self,old,new,**kwargs):
  options={"complete":True,"expected_count":len(new),"same_renderer":True};options.update(kwargs)
  return plan_release(old,new,**options)
 def test_edit_publish_archive(self):
  self.assertEqual(self.plan([(A,"r1"),(B,"r1")],[(A,"r2"),(C,"r1")]),{"render":[C,A],"reuse":[],"remove":[B]})
 def test_reuse_and_rename(self):
  self.assertEqual(self.plan([(A,"r1"),(B,"r1")],[(A,"r1"),(D,"r1")]),{"render":[D],"reuse":[A],"remove":[B]})
 def test_renderer_change(self):
  self.assertEqual(self.plan([(A,"r1")],[(A,"r1")],same_renderer=False)["render"],[A])
 def test_fail_closed(self):
  for rows,opts in [([],{}),([(A,"r1")],{"complete":False}),([(A,"r1")],{"expected_count":2}),([(A,"r1"),(A,"r2")],{}),([("/admin","r1")],{}),([(A,"")],{})]:
   with self.assertRaises(ValueError):self.plan([(A,"r1")],rows,**opts)
 def test_large_inventory_one_edit(self):
  rows=[(f"/atlas/gwiazdy/test-{i}","r1") for i in range(10000)]
  changed=rows.copy();changed[712]=(changed[712][0],"r2")
  p=self.plan(rows,changed)
  self.assertEqual(p["render"],[changed[712][0]]);self.assertEqual(len(p["reuse"]),9999);self.assertEqual(p["remove"],[])
if __name__=="__main__":unittest.main()
