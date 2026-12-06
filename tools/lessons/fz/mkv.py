# mkv.py: ghép bảng từ của sách (tsv) với phần bổ sung → L.V
import json,sys,re
POS={"名":"dt.","动":"đgt.","形":"tt.","副":"phó từ","连":"liên từ","介":"giới từ","叹":"thán từ","数":"số từ","成":"thành ngữ","量":"lượng từ","代":"đại từ","助":"trợ từ"}
def build(tsv, extra, T, out_js, groups):
    rows=[l.split('\t') for l in open(tsv).read().strip().split('\n')]
    V=[]
    text=''.join(T)
    for i,r in enumerate(rows):
        hz,py,pos,defi=r[0],r[1],r[2],r[3]
        e=extra[hz]  # [hv, nghĩa, key, tag, ví dụ, dịch, [kết hợp], note]
        hzc=re.sub(r'（.*?）|\(.*?\)','',hz)
        # câu trong bài: tìm mệnh đề chứa từ
        m=re.search(r'[^，。！？；：“”]*'+re.escape(hzc)+r'[^，。！？；：“”]*',text)
        V.append([i+1,hz,py,"/".join(POS.get(p,p) for p in pos.split('、')) if pos else "",e[0],e[1],e[2],e[3],defi,m.group(0) if m else "",e[4],e[5],e[6],e[7]])
    open(out_js,'w').write('L.V = '+json.dumps(V,ensure_ascii=False)+';\nL.vgroups = '+json.dumps(groups,ensure_ascii=False)+';\n')
    return V
