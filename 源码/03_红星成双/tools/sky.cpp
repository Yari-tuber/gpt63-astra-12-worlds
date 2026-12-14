// Original procedural sky plate. Coordinates in Einstein-angle units, Y down.
// clang++ -O3 -std=c++17 tools/sky.cpp -o sky && ./sky > sky.bmp
#include <cstdio>
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <random>
using namespace std;
const int W=3840,H=2160;
const float scale=W/8.f;
struct Pixel {float r,g,b;void add(float k,float R,float G,float B){r+=k*R;g+=k*G;b+=k*B;}};
static Pixel frame[H][W];
mt19937 gen(43067);
float rnd(){return gen()*(1./4294967296.);}
float grid[512][512];
float lerp(float a,float b,float t){return a+(b-a)*t;}
float noise(float x,float y){
 int i=floor(x),j=floor(y); x-=i;y-=j;
 x=x*x*(3-2*x);y=y*y*(3-2*y);
 auto a=grid[j&511], b=grid[(j+1)&511];
 return lerp(lerp(a[i&511],a[(i+1)&511],x),lerp(b[i&511],b[(i+1)&511],x),y);
}
float cloud(float x,float y,int n=8,float decay=.58){
 float v=0,a=1;
 for(int j=0;j<n;j++){
  v+=a*noise(x,y);a*=decay;
  float h=x*1.662-y*1.219+23.14;
  y=x*1.219+y*1.662+83.7;x=h;
 }
 return v;
}
float sq(float x){return x*x;}
float gaussian(float f){return exp(-f*f);}
float band(float x,float y){return (y+.47*x+.11*sinf(3.2*x)-.04);}
void star(float x,float y,float radius,float power,float R,float G,float B,bool flare){
 int s=ceil(radius*(flare?31:3.1));
 for(int j=max(0,(int)y-s);j<=min(H-1,(int)y+s);j++){
 for(int i=max(0,(int)x-s);i<=min(W-1,(int)x+s);i++){
  float dx=(i-x)/radius,dy=(j-y)/radius, r2=dx*dx+dy*dy;
  float l=power*exp(-r2);
  if(flare){
   float t=power*(.095f*exp(-r2/10)+.017f*exp(-r2/90)+.004f*exp(-r2/340));
   if(radius>1.55){
    float a=dx-.14*dy,b=dy+.14*dx;
    t+=power*.125f*exp(-min(a*a,b*b)*14-sqrt(r2)*.21f);
   }
   frame[j][i].add(t,R*.70,G*.91,B*1.34);
  }
  frame[j][i].add(l,R,G,B);
 }}
}
void integer(int n,int bytes=4){while(bytes--){putchar(n&255);n>>=8;}}
int main(){
 for(auto &row:grid)for(float &e:row)e=rnd()*2-1;
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  float x=(i-W/2)/scale,y=(j-H/2)/scale;
  float h=band(x,y),u=x*.86-y*.48;
  float q=cloud(x*2+100,y*2,6),v=cloud(x*1.6,y*1.6+12,5);
  float w=h+.16*q+.09*v;
  float a=cloud(2.7*u+.65*v,6*h+.94*q,9,.65);
  float b=cloud(5*u+.74*q+50,11*h+.92*v,8,.66);
  float d=cloud(7*u+v,12*h+q+61,7,.69);
  float frost=cloud(22*u+q,29*h+42,5,.78);
  float veil=gaussian(w/.71);
  float core=gaussian((w+.09*a)/.236);
  float haze=exp(.51*a+.24*b+.12*frost);
  float dust=clamp(.54*d+.27*b+.16*a+.28,0.,1.);
  float mag=(.32+.28*veil+.53*core)*(.72+.34*v+.31*q);
  float lane=gaussian((h+.08*b-.04+.08*q)/.077);
  float light=(.46*veil+.96*core)*(.3+.74*mag)*haze*(1-.86*dust)*(1-.79*lane);
  float f=(rnd()-.5)*2.5;
  auto &p=frame[j][i];p={4+f,8+f,17+f};
  p.add((1+.37*v+.26*a+.19*q)*(.46+veil),4.8,9,17);
  p.add(light,20,36,57);
  p.add(max(0.f,light-.6f),15,13,8);
  p.add(veil*max(0.,.62-.57*b+.24*d)*haze*(1-.76*dust),10,5,10);
  p.add(max(0.f,frost)*light,9,11,16);
 }
 for(int n=0;n<290000;n++){
  float x=rnd()*W,y=rnd()*H;
  if(n>85000)y=H/2+scale*((rnd()+rnd()+rnd()-1.5)*.78-band((x-W/2)/scale,0));
  float l=pow(rnd(),6);
  star(x,y,.43+rnd()*.66,5+77*l,.69,.82,1,false);
 }
 for(int n=0;n<18300;n++){
  float x=rnd()*W,y=rnd()*H;
  float l=pow(rnd(),8),c=rnd();
  float r=.53+.47*rnd()+.39*l;
  if(n<215)r=1.25+pow(rnd(),3)*1.37;
  float light=n<215?240+rnd()*380:47+l*291;
  star(x,y,r,light,.47+.59*c,.68+.30*c,1.14-.25*c,n<215||l>.6);
 }
 putchar('B');putchar('M');integer(W*H*3+54);integer(0);integer(54);integer(40);integer(W);integer(H);
 integer(1,2);integer(24,2);integer(0);integer(W*H*3);for(int i=0;i<4;i++)integer(0);
 auto tonemap=[](float f){return int(f<143?f:255-112*exp(-(f-143)/112));};
 for(int j=H-1;j>=0;j--)for(auto &p:frame[j]){putchar(tonemap(p.b));putchar(tonemap(p.g));putchar(tonemap(p.r));}
}
