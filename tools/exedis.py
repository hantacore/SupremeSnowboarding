"""Desassemble une fonction de Supreme.exe (outil d'analyse, pas necessaire pour jouer).
Usage : python3 tools/exedis.py <adresse hex> [octets hex] [chemin de Supreme.exe]
L'exe d'origine n'est pas dans le depot (il reste dans vos propres fichiers)."""
import pefile,capstone,struct,sys,re
EXE=sys.argv[3] if len(sys.argv)>3 else 'Supreme.exe'
pe=pefile.PE(EXE);base=pe.OPTIONAL_HEADER.ImageBase
def rd(va,n):return pe.get_data(va-base,n)
md=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_32)
def dis(a,n=0x400,stop=True):
    code=rd(a,n);rets=0
    for i in md.disasm(code,a):
        s=f"{i.address:x} {i.mnemonic} {i.op_str}"
        m=re.search(r'\[0x([0-9a-f]{6,8})\]',i.op_str)
        if m and 0x460000<=int(m.group(1),16)<0x490000:
            try:s+="   ; = %g"%struct.unpack('<f',rd(int(m.group(1),16),4))[0]
            except: pass
        print(s)
        if i.mnemonic=='ret' and stop:
            rets+=1
            if rets>=1:break
if __name__=='__main__': dis(int(sys.argv[1],16),int(sys.argv[2],16) if len(sys.argv)>2 else 0x400)
