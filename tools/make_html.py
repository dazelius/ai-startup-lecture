import json,sys
app=open(sys.argv[1],encoding='utf8').read()
b=json.load(open(sys.argv[2],encoding='utf8'))
seed={'version':1,'id':b['document']['id'],'savedAt':b['savedAt'],'document':b['document'],'assets':{}}
old='<script id="boot-data" type="application/json">{"version":1,"id":"one-page-memo-v1"}</script>'
assert app.count(old)==1
s=json.dumps(seed,ensure_ascii=False).replace('</','<\\/')
open(sys.argv[3],'w',encoding='utf8').write(app.replace(old,'<script id="boot-data" type="application/json">'+s+'</script>'))
