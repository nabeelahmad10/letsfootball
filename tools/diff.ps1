# Compares two page pictures: share of ink pixels that do not line up (within 1px), and saves an overlay.
param($A,$B,$Out,[int]$Tol=1)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;using System.Drawing;using System.Drawing.Imaging;using System.Runtime.InteropServices;
public static class PD{public static int T=1;static byte[] L(Bitmap b,out int w,out int h){w=b.Width;h=b.Height;var d=b.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);var r=new byte[w*h*4];Marshal.Copy(d.Scan0,r,0,r.Length);b.UnlockBits(d);return r;}
static bool K(byte[] p,int i){return p[i]+p[i+1]+p[i+2]<420;}
static bool N(byte[] p,int w,int h,int x,int y){for(int a=-T;a<=T;a++)for(int c=-T;c<=T;c++){int X=x+a,Y=y+c;if(X>=0&&Y>=0&&X<w&&Y<h&&p[(Y*w+X)*4]+p[(Y*w+X)*4+1]+p[(Y*w+X)*4+2]<600)return true;}return false;}
public static string Go(string a,string b,string o){using(var A=new Bitmap(a))using(var B=new Bitmap(b)){int w,h,w2,h2;var p=L(A,out w,out h);var q=L(B,out w2,out h2);if(w!=w2||h!=h2)return "SIZE "+w+"x"+h+" vs "+w2+"x"+h2;long ink=0,bad=0;var O=new Bitmap(w,h);var r=new byte[w*h*4];int first=-1;
for(int y=0;y<h;y++)for(int x=0;x<w;x++){int i=(y*w+x)*4;bool k=K(p,i),l=K(q,i);r[i]=r[i+1]=r[i+2]=r[i+3]=255;if(k){ink++;if(!N(q,w,h,x,y)){bad++;if(first<0)first=y;r[i]=0;r[i+1]=0;}else r[i]=r[i+1]=r[i+2]=170;}if(l){ink++;if(!N(p,w,h,x,y)){bad++;if(first<0)first=y;r[i+1]=0;r[i+2]=0;}}}
var d=O.LockBits(new Rectangle(0,0,w,h),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);Marshal.Copy(r,0,d.Scan0,r.Length);O.UnlockBits(d);O.Save(o);return String.Format("mismatch {0:0.000}%  first at y={1}/{2}",100.0*bad/ink,first,h);}}}
'@
[PD]::T=$Tol; [PD]::Go((Resolve-Path $A),(Resolve-Path $B),$Out)
