import json,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
def get(u,p):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    if os.path.exists(p) and os.path.getsize(p)>0: return
    subprocess.run(['curl','-s','-m','100','-A','ref-lookup/1.0',u,'-o',p])
J=[]
for a in ['fir_sapling_medium','island_tree_01','island_tree_02','fern_02','grass_medium_01','grass_bermuda_01','shrub_04','wild_rooibos_bush','tree_small_02']:
    g=json.load(open(f'f_{a}.json'))['gltf']['1k']['gltf']; J.append((g['url'],f'{a}/{a}.gltf')); J+=[(v['url'],f'{a}/{k}') for k,v in g['include'].items()]
for a in ['asphalt_02','leafy_grass','aerial_grass_rock','rock_face_03','japanese_stone_wall','mossy_stone_wall','brown_mud_leaves_01']:
    p=f'x_{a}.json'; get(f'https://api.polyhaven.com/files/{a}','./'+p); j=json.load(open(p))
    for m in ('Diffuse','nor_gl','Rough','AO'):
        if m in j: J.append((j[m]['1k']['jpg']['url'],f'tex/{a}_{m}.jpg'))
with ThreadPoolExecutor(6) as e: list(e.map(lambda q:get(*q),J))
print(len(J),'Dateien')
