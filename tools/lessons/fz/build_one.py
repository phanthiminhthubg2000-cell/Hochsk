import re,sys,os,glob
B='/home/claude/fz/'
def build(d,out,title):
    head=open(B+'head.html').read()
    head=re.sub(r'<title>[^<]*</title>','<title>'+title+' · HSK GARDEN</title>',head)
    head=head.replace('</style>',open(B+'fz.css').read()+'</style>',1)
    data='(function(){'+''.join(open(f).read() for f in sorted(glob.glob(d+'/p*.js')))+'\nwindow.LESSON=L;})();'
    eng=open(B+'fz-engine.min.js').read()
    os.makedirs(os.path.dirname(out),exist_ok=True)
    open(out,'w').write(head+'<script>'+data+'</script>\n<script>'+eng+'</script>\n</body></html>')
for d in sorted(glob.glob(B+'data/z*')):
    n=int(d[-2:]); book=1 if n<=15 else 2; k=n if n<=15 else n-15
    txt=open(d+'/p1.js').read(); t=re.search(r'"?title"?: "([^"]+)"',txt).group(1)
    if len(sys.argv)>1 and str(n) not in sys.argv[1:]: continue
    build(d,'/home/claude/hochsk/public/lectures/fz-z%d/LESSON_%02d.html'%(book,k),'高级综合 %s · Bài %d · %s'%('I' if book==1 else 'II',k,t))
    print('built',n,t)
