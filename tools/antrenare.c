// TD(lambda) pentru table; pozitia e mereu vazuta de cel care urmeaza sa arunce
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <time.h>
#define NI 200
#define NH 96
#define NO 3
typedef struct { int8_t b[2][25]; } P;            // b[0]=cel la rand, b[1]=celalalt; 24=bara
static float W1[NH][NI], B1[NH], W2[NO][NH], B2[NO];
typedef struct { uint64_t s; } R;
static inline uint32_t rnd(R*r){ r->s^=r->s<<13; r->s^=r->s>>7; r->s^=r->s<<17; return (r->s*0x2545F4914F6CDD1DULL)>>32; }
static inline int die(R*r){ return rnd(r)%6+1; }
static int enc(const P*p,int*ix,float*v){ int n=0;
  int pip[2]={0,0},on[2]={0,0};
  for(int s=0;s<2;s++){ for(int i=0;i<24;i++){int c=p->b[s][i]; if(!c)continue; pip[s]+=c*(i+1);on[s]+=c; int k=s*98+i*4;
      if(c==1){ix[n]=k;v[n++]=1;} if(c>=2){ix[n]=k+1;v[n++]=1;} if(c>=3){ix[n]=k+2;v[n++]=1;} if(c>3){ix[n]=k+3;v[n++]=(c-3)/2.f;} }
    int c=p->b[s][24]; pip[s]+=25*c;on[s]+=c; if(c){ix[n]=s*98+96;v[n++]=c/2.f;} if(on[s]<15){ix[n]=s*98+97;v[n++]=(15-on[s])/15.f;} }
  ix[n]=196;v[n++]=pip[0]/167.f; ix[n]=197;v[n++]=pip[1]/167.f; ix[n]=198;v[n++]=(pip[1]-pip[0])/50.f;
  int a=24,b=24; while(a>=0&&!p->b[0][a])a--; while(b>=0&&!p->b[1][b])b--; if(a+b>=23||a==24||b==24){ix[n]=199;v[n++]=1;}
  return n; }
static void fwd(const P*p,float*o,float*h,int*ix,float*v,int*nn){ int I[80];float V[80];float H[NH]; if(!ix){ix=I;v=V;} if(!h)h=H; int n=enc(p,ix,v); if(nn)*nn=n;
  memcpy(h,B1,sizeof(float)*NH);
  static __thread float dummy;(void)dummy;
  for(int j=0;j<NH;j++){float s=B1[j];for(int k=0;k<n;k++)s+=W1[j][ix[k]]*v[k]; h[j]=s>0?s:0.01f*s;}
  for(int q=0;q<NO;q++){float s=B2[q];for(int j=0;j<NH;j++)s+=W2[q][j]*h[j]; o[q]=1/(1+expf(-s));} }
static inline float eq(const float*o){ return 2*o[0]-1+o[1]-o[2]; }
static int off(const int8_t*b){int s=15;for(int i=0;i<25;i++)s-=b[i];return s;}
#define MX 3000
typedef struct { P l[MX]; int n, best; } L;
static void gen(P*p,const int*d,int k,int nd,int dep,int from,L*l){ int any=0;
  if(k<nd){ int D=d[k]; int8_t*m=p->b[0],*o=p->b[1]; int lo=m[24]?24:0,hi=m[24]?24:from; int max=24; while(max>=0&&!m[max])max--;
    for(int i=hi;i>=lo;i--){ if(!m[i])continue; int t=i-D; if(t>=0){ if(o[23-t]>1)continue; } else { if(max>5)continue; if(t<-1&&max>i)continue; }
      P q=*p; q.b[0][i]--; if(t>=0){q.b[0][t]++; if(q.b[1][23-t]==1){q.b[1][23-t]=0;q.b[1][24]++;}}
      any=1; gen(&q,d,k+1,nd,dep+1,(d[0]==d[nd-1])?(q.b[0][24]?24:(i==24?23:i)):23,l); } }
  if(!any){ if(dep<l->best)return; if(dep>l->best){l->best=dep;l->n=0;} for(int i=0;i<l->n;i++)if(!memcmp(&l->l[i],p,sizeof(P)))return; if(l->n<MX)l->l[l->n++]=*p; } }
static void moves(const P*p,int a,int b,L*l){ l->n=0;l->best=0; P q=*p; if(a==b){int d[4]={a,a,a,a};gen(&q,d,0,4,0,24,l);return;}
  int hi=a>b?a:b,lo=a>b?b:a; int d1[2]={hi,lo},d2[2]={lo,hi}; gen(&q,d1,0,2,0,24,l); int n1=l->n,b1=l->best; 
  if(b1==1){ L t; t.n=0;t.best=0; q=*p; gen(&q,d2,0,2,0,24,&t); if(t.best==2)*l=t; return; } // hi se poate juca: ramane hi
  q=*p; gen(&q,d2,0,2,0,24,l); (void)n1; }
static void flip(P*p){ int8_t t[25]; memcpy(t,p->b[0],25);memcpy(p->b[0],p->b[1],25);memcpy(p->b[1],t,25); }
static const P START={{{0,0,0,0,0,5,0,3,0,0,0,0,5,0,0,0,0,0,0,0,0,0,0,2,0},{0,0,0,0,0,5,0,3,0,0,0,0,5,0,0,0,0,0,0,0,0,0,0,2,0}}};
static int term(const P*p,float*o){ // p dupa mutare, vazut de adversar (la rand); a castigat cel care a mutat?
  if(off(p->b[1])<15)return 0; o[0]=0;o[1]=0;o[2]=off(p->b[0])==0; return 1; }
static int pick(const P*p,int a,int b,P*out,float*bo,L*l){ moves(p,a,b,l); float be=9; for(int i=0;i<l->n;i++){ P q=l->l[i]; flip(&q); float o[3]; if(!term(&q,o))fwd(&q,o,0,0,0,0); float e=eq(o); if(e<be){be=e;*out=q;memcpy(bo,o,12);} } return l->n; }
static float ALPHA=0.02f,LAM=0.7f; static long GAMES,done_; static int NT=3;
static void*work(void*arg){ R r={0x9E3779B97F4A7C15ULL*(uint64_t)((long)arg+1)^(uint64_t)time(0)*7919}; for(int i=0;i<20;i++)rnd(&r); L*l=malloc(sizeof(L)); static __thread P tr[600]; static __thread float vo[600][3];
  for(;;){ long g=__sync_fetch_and_add(&done_,1); if(g>=GAMES)break; float prog=(float)g/GAMES; float al=ALPHA*(prog<.5?1:powf(.05f,(prog-.5f)*2)); float lam=prog<.2?.8f:prog<.6?.5f:.2f;
    P p=START; int n=0; float fin[3]; int a,b; do{a=die(&r);b=die(&r);}while(a==b);
    if(rnd(&r)%6==0){ // incepe uneori dintr-o cursa / scoatere aleatoare, ca reteaua sa stie si finalurile
      memset(&p,0,sizeof p); for(int s=0;s<2;s++){int k=3+rnd(&r)%13,span=4+rnd(&r)%8; for(int i=0;i<k;i++)p.b[s][rnd(&r)%span]++;} a=die(&r);b=die(&r); }
    int ended=0;
    while(n<598){ tr[n]=p; P q; float o[3]; pick(&p,a,b,&q,o,l); memcpy(vo[n],o,12); n++; if(term(&q,fin)){ended=1;break;} p=q; a=die(&r);b=die(&r); }
    if(!ended)continue;
    // tinta: din perspectiva celui la rand in tr[i]; urmatoarea e vazuta de adversar
    float G[3]={1-fin[0],fin[2],fin[1]};
    for(int i=n-1;i>=0;i--){ float T[3]; if(i==n-1)memcpy(T,G,12); else { float o[3]; memcpy(o,vo[i],12); float bs[3]={1-o[0],o[2],o[1]}; float fl[3]={1-G[0],G[2],G[1]}; for(int k=0;k<3;k++)T[k]=(1-lam)*bs[k]+lam*fl[k]; memcpy(G,T,12); }
      int ix[80],nn; float v[80],h[NH],o[3]; fwd(&tr[i],o,h,ix,v,&nn); float dh[NH]; memset(dh,0,sizeof dh);
      for(int q=0;q<3;q++){ float e=(T[q]-o[q])*al; for(int j=0;j<NH;j++){dh[j]+=e*W2[q][j]; W2[q][j]+=e*h[j]*.3f;} B2[q]+=e*.3f; }
      for(int j=0;j<NH;j++){ float e=dh[j]*(h[j]>0?1:.01f); for(int k=0;k<nn;k++)W1[j][ix[k]]+=e*v[k]; B1[j]+=e; } }
    if(g%50000==0){fprintf(stderr,"%ld len %d W(start)=",g,n);float o[3];fwd(&START,o,0,0,0,0);fprintf(stderr,"%.3f %.3f %.3f\n",o[0],o[1],o[2]);}
  } return 0; }
static void save(const char*f){FILE*x=fopen(f,"wb");fwrite(W1,sizeof W1,1,x);fwrite(B1,sizeof B1,1,x);fwrite(W2,sizeof W2,1,x);fwrite(B2,sizeof B2,1,x);fclose(x);}
static int load(const char*f){FILE*x=fopen(f,"rb");if(!x)return 0;int k=fread(W1,sizeof W1,1,x)+fread(B1,sizeof B1,1,x)+fread(W2,sizeof W2,1,x)+fread(B2,sizeof B2,1,x);fclose(x);return k==4;}
static void prt(const P*q){ for(int i=0;i<24;i++)if(q->b[1][i]!=START.b[0][i])printf(" %d:%+d",i+1,q->b[1][i]-START.b[0][i]); }
int main(int c,char**v){ GAMES=atol(v[1]); if(c>4)ALPHA=atof(v[4]); R r={12345}; for(int j=0;j<NH;j++)for(int i=0;i<NI;i++)W1[j][i]=((int)(rnd(&r)%2001)-1000)/8000.f; for(int q=0;q<3;q++)for(int j=0;j<NH;j++)W2[q][j]=((int)(rnd(&r)%2001)-1000)/6000.f; B2[1]=B2[2]=-1;
  if(c>3)load(v[3]); time_t t0=time(0); pthread_t t[8]; for(long i=0;i<NT;i++)pthread_create(&t[i],0,work,(void*)i); for(int i=0;i<NT;i++)pthread_join(t[i],0);
  fprintf(stderr,"%lds\n",(long)(time(0)-t0)); if(GAMES)save(v[2]); L*l=malloc(sizeof(L)); for(int a=1;a<=6;a++)for(int b=1;b<a;b++){P q;float o[3];pick(&START,a,b,&q,o,l);printf("%d-%d",a,b);prt(&q);printf("  eq %.3f\n",-eq(o));} }
