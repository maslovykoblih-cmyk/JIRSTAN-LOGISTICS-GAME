import sys
from PIL import Image
o,n,*f=sys.argv[1:]; n=int(n); L=[Image.open(x).convert('RGB') for x in f]; w,h=L[0].size; c=Image.new('RGB',(w*n,h*((len(L)+n-1)//n)))
for i,m in enumerate(L): c.paste(m,((i%n)*w,(i//n)*h))
c.save(o)
