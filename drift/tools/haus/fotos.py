# Fotos aller Fassaden. Je Bild: Modell, Name, Seite, Ausschnitt in Metern des Modells, Pixel je Meter
import subprocess,json
A={
 'g_laden':[['laden_v','vorn',[-2.02,2.02,0,8.04,-9,9],52],['laden_s','rechts',[-2.02,2.02,0,8.04,-9,9],52]],
 'g_apart':[['apart_v','rechts',[-2.28,2.5,0,10.66,-9,9],52],['apart_s','vorn',[-3.57,3.55,0,10.4,-9,9],36],['apart_h','hinten',[-3.55,3.57,0,10.4,-9,9],36]],
 'g_haus':[['haus_v','hinten',[-5.02,5.02,0,15.6,-40,40],34],['haus_r','links',[-9.53,5.53,0,15.6,-40,40],32],['haus_l','rechts',[-5.53,9.53,0,15.6,-40,40],32],['haus_o','oben',[-5.02,5.02,-5.53,9.53,-40,40],10]],
 'g_binbows':[['bin_v','vorn',[-9.04,9.01,0,10.26,-20,20],44],['bin_r','rechts',[-8.29,9.26,0,10.26,-8.55,20],28],['bin_l','links',[-9.26,8.29,0,10.26,-8.55,20],28],['bin_h','hinten',[-9.01,9.04,0,10.26,-9.4,20],24],['bin_o','oben',[-9.04,9.01,-8.29,9.26,-20,20],12]],
 'g_gross2':[['surya','vorn',[-9.69,-3.5,0,5.6,-9,9],46],['makmur','vorn',[-3.45,3.39,0,5.6,-9,9],46],['putz','hinten',[3.75,9.65,0,5.4,-9,9],30],['putz2','hinten',[-3.35,3.3,0,5.2,-9,9],30]],
 'g_torii':[['torii','vorn',[-16.01,16.01,0,24.71,-9,9],10]],
}
Z=[['reihe','vorn',[-7.3,24.55,0,15.4,-4.5,60],40],['reihe_m','vorn',[-7.3,24.55,0,15.4,-4.5,60],40],['ziegel','vorn',[24.6,32.45,0,14.5,-3.2,60],40],['ziegel_m','vorn',[24.6,32.45,0,14.5,-3.2,60],40],['braun','vorn',[32.45,39.95,0,15.4,-1.3,60],40],['braun_m','vorn',[32.45,39.95,0,15.4,-1.3,60],40],
 ['gelb','links',[10.8,19.75,0.2,11.45,-60,60],40],['creme','vorn',[32.9,47.7,0.2,11.4,-60,60],36],['gruen','links',[2.5,10.8,0.2,7.8,-60,60],40],['gruen_m','links',[2.5,10.8,0.2,7.8,-60,60],40],['dach_rot','oben',[33.5,47,-19.4,-13,-60,60],20],['dach_gruen','oben',[33,43,-10.5,-4,-60,60],20],['dach_grau','oben',[10,24,1,10.5,-60,60],20],['kachel','rechts',[-1,9,1,14,-60,60],18]]
P=[subprocess.Popen(['timeout','100','node','o.cjs','g_gross1',json.dumps(Z)])]
L=list(A.items())
for i in range(0,len(L),2):
    q=[subprocess.Popen(['timeout','100','node','o.cjs',n,json.dumps(v)],stdout=subprocess.DEVNULL) for n,v in L[i:i+2]]; [p.wait() for p in q]
P[0].wait()
