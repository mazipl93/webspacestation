"""Offline planning only: compare a complete published inventory with a release.

The reader must supply a successful, complete, consistent inventory (never
a partial page, a cached sitemap, or a fallback empty result). This module
does not read the DB, modify files, deploy, or contact Cloudflare.
"""
from portal_snapshot_store import ROUTE

def index(rows):
    by_path={}
    for path,revision in rows:
        if not isinstance(path,str) or len(path)>300 or not ROUTE.fullmatch(path):
            raise ValueError("invalid public route")
        if not isinstance(revision,str) or not revision.strip() or len(revision)>128:
            raise ValueError("invalid revision")
        if path in by_path:
            raise ValueError("duplicate public route")
        by_path[path]=revision
    return by_path

def plan_release(current, published, *, complete, expected_count, same_renderer):
    if complete is not True:
        raise ValueError("incomplete inventory; keep previous release")
    if type(expected_count) is not int or expected_count<0:
        raise ValueError("invalid inventory count")
    old=index(current)
    new=index(published)
    if len(new)!=expected_count:
        raise ValueError("inventory count mismatch")
    # Refuse unexpected wholesale removal; require a distinct reviewed operation.
    if old and not new:
        raise ValueError("empty inventory; review before removing all pages")
    if type(same_renderer) is not bool:
        raise ValueError("renderer identity required")
    remove=sorted(old.keys()-new.keys())
    reuse=sorted(p for p,r in new.items() if same_renderer and old.get(p)==r)
    reuse_set=set(reuse)
    render=sorted(p for p in new if p not in reuse_set)
    return {"render":render,"reuse":reuse,"remove":remove}
