import re,sys,os,glob
B='/home/claude/fz/'
def build(data_files,out,title):
    head=open(B+'head.html').read()
    head=re.sub(r'<title>[^<]*</title>','<title>'+title+' · HSK GARDEN</title>',head)
    head=head.replace('</style>',open(B+'fz.css').read()+'</style>',1)
    data='(function(){'+''.join(open(f).read() for f in data_files)+'\nwindow.LESSON=L;})();'
    eng=open(B+'fz-engine.min.js').read()
    os.makedirs(os.path.dirname(out),exist_ok=True)
    open(out,'w').write(head+'<script>'+data+'</script>\n<script>'+eng+'</script>\n</body></html>')
build([B+'data/p%d.js'%k for k in range(1,5)],'/home/claude/hochsk/public/lectures/fz-z1/LESSON_01.html','高级综合 I · Bài 1 · 享受旅行')
