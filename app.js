const $=id=>document.getElementById(id);
const paths={
 calc:'<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M7 7h10M8 12h1m6 0h1m-8 4h1m6 0h1"/>',
 spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
 notes:'<path d="M5 3h13a2 2 0 0 1 2 2v15H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2Zm0 14h15M9 7h7m-7 4h5"/>',
 code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',
 hist:'<path d="M3 12a9 9 0 1 1 3 7M3 5v7h7m2-5v5l4 2"/>',
 mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
 send:'<path d="m3 3 19 9-19 9 4-9Zm4 9h15"/>',
 wave:'<path d="M2 12h3l2-6 4 13 3-15 3 12 2-4h3"/>',
 bulb:'<path d="M9 18h6m-5 3h4M8 15c0-3-3-4-3-8a7 7 0 0 1 14 0c0 4-3 5-3 8l-1 2H9Z"/>',
 graph:'<path d="M3 3v18h18M5 16l5-7 4 4 7-10"/>'
};
const icon=n=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+paths[n]+'</svg>';
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{toast('Storage unavailable. Changes will last only for this session.');return false}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let timer;function toast(s){$('toast').textContent=s;$('toast').style.display='block';clearTimeout(timer);timer=setTimeout(()=>$('toast').style.display='none',2600)}
function pretty(n){if(!Number.isFinite(n))throw Error('Result is undefined');return String(Number(n.toPrecision(12)))}
function parse(s){
s=s.replace(/²/g,'^2').replace(/³/g,'^3').replace(/π/g,'pi').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\*\*/g,'^');
let tokens=s.match(/(?:\d*\.\d+|\d+\.?\d*)(?:e[+-]?\d+)?|[a-zA-Z]+|[()+\-*/^%]/g)||[];
if(tokens.join('')!==s.replace(/\s/g,''))throw Error('Unsupported expression');
tokens=tokens.flatMap((t,j)=>j&&(/^\d|^\./.test(tokens[j-1])||[')', 'x','pi','e'].includes(tokens[j-1]))&&(/^[a-z(]/.test(t))?['*',t]:[t])
let i=0;function atom(){let t=tokens[i++];if(t==='-')return ['neg',power()];if(t==='+')return atom();if(t==='('){let a=sum();if(tokens[i++]!==')')throw Error('Missing )');return a}if(t===undefined)throw Error('Incomplete expression');if(/^\d|^\./.test(t))return ['n',Number(t)];if(['x','pi','e'].includes(t))return ['v',t];if(['sin','cos','tan','sqrt','ln','log','exp','abs'].includes(t)){if(tokens[i++]!=='(')throw Error('Use function parentheses');let a=sum();if(tokens[i++]!==')')throw Error('Missing )');return [t,a]}throw Error('Unknown symbol '+t)}
function power(){let a=atom();while(tokens[i]==='%'){i++;a=['/',a,['n',100]]}if(tokens[i]==='^'){i++;a=['^',a,power()]}return a}
function product(){let a=power();while(['*','/'].includes(tokens[i])){let op=tokens[i++];a=[op,a,power()]}return a}
function sum(){let a=product();while(['+','-'].includes(tokens[i])){let op=tokens[i++];a=[op,a,product()]}return a}
let a=sum();if(i!==tokens.length)throw Error('Use explicit multiplication');return a}
const N=n=>['n',n], X=['v','x'];
function ev(a,x){let [o,l,r]=a;if(o==='n')return l;if(o==='v')return l==='pi'?Math.PI:l==='e'?Math.E:x;let v=ev(l,x),w=r?ev(r,x):0;switch(o){case '+':return v+w;case '-':return v-w;case '*':return v*w;case '/':return v/w;case '^':return v**w;case 'neg':return -v;case 'ln':return Math.log(v);case 'log':return Math.log10(v);default:return Math[o](v)}}
function simpl(a){let [o,l,r]=a;if(o==='n'||o==='v')return a;l=simpl(l);if(r)r=simpl(r);if(l[0]==='n'&&(!r||r[0]==='n')){try{let v=ev([o,l,r],0);if(Number.isFinite(v))return N(v)}catch{}}
let is=(v,n)=>v&&v[0]==='n'&&v[1]===n;
if(o==='+'||o==='-'){if(is(r,0))return l;if(o==='+'&&is(l,0))return r}
if(o==='*'){if(is(l,0)||is(r,0))return N(0);if(is(l,1))return r;if(is(r,1))return l}
if(o==='/'){if(is(r,1))return l}
if(o==='^'){if(is(r,0))return N(1);if(is(r,1))return l}
return r?[o,l,r]:[o,l]}
function diff(a){let [o,l,r]=a,d=diff;if(o==='n')return N(0);if(o==='v')return N(l==='x'?1:0);if(o==='+'||o==='-')return [o,d(l),d(r)];if(o==='neg')return ['neg',d(l)];if(o==='*')return ['+',['*',d(l),r],['*',l,d(r)]];if(o==='/')return ['/', ['-',['*',d(l),r],['*',l,d(r)]],['^',r,N(2)]];if(o==='^'&&r[0]==='n')return ['*',['*',r,['^',l,N(r[1]-1)]],d(l)];
let outer={sin:['cos',l],cos:['neg',['sin',l]],exp:['exp',l],ln:['/',N(1),l],sqrt:['/',N(1),['*',N(2),['sqrt',l]]],tan:['/',N(1),['^',['cos',l],N(2)]]}[o];if(!outer)throw Error('Derivative unsupported for this expression');return ['*',outer,d(l)]}
function integ(a){let [o,l,r]=a;if(o==='n')return ['*',a,X];if(o==='v'&&l==='x')return ['/', ['^',X,N(2)],N(2)];if(o==='^'&&fmt(l)==='x'&&r[0]==='n'&&r[1]!==-1)return ['/', ['^',X,N(r[1]+1)],N(r[1]+1)];if(o==='+'||o==='-')return [o,integ(l),integ(r)];if(o==='*'&&l[0]==='n')return ['*',l,integ(r)];if(o==='sin'&&fmt(l)==='x')return ['neg',['cos',X]];if(o==='cos'&&fmt(l)==='x')return ['sin',X];throw Error('Integration supports polynomials, sin(x), cos(x)')}
function fmt(a){let [o,l,r]=a;if(o==='n'||o==='v')return String(l);if(o==='neg')return '(-'+fmt(l)+')';if(r)return '('+fmt(l)+' '+o+' '+fmt(r)+')';return o+'('+fmt(l)+')'}
function matrix(op){try{let a=JSON.parse($('ma').value),b=JSON.parse($('mb').value);const valid=m=>Array.isArray(m)&&m.length&&m.every(r=>Array.isArray(r)&&r.length===m[0].length&&r.every(Number.isFinite));if(!valid(a)||(['Multiply','Add'].includes(op)&&!valid(b)))throw Error('Use rectangular numeric arrays');let v;if(op==='Add'){if(a.length!==b.length||a[0].length!==b[0].length)throw Error('Dimensions must match');v=a.map((r,i)=>r.map((x,j)=>x+b[i][j]))}else if(op==='Multiply'){if(a[0].length!==b.length)throw Error('Incompatible dimensions');v=a.map(r=>b[0].map((_,j)=>r.reduce((s,x,k)=>s+x*b[k][j],0)))}else{if(a.length!==2||a[0].length!==2)throw Error('Determinant and inverse require 2×2');let [[p,q],[r,s]]=a,d=p*s-q*r;if(op==='Determinant')v=d;else{if(!d)throw Error('Singular matrix');v=[[s/d,-q/d],[-r/d,p/d]]}}answer=JSON.stringify(v);expr=op+' '+JSON.stringify(a)+(['Multiply','Add'].includes(op)?' and '+JSON.stringify(b):'');$('expr').value=expr;$('result').textContent=answer;record(expr,answer)}catch(e){toast(e.message)}}
function voice(){let target=$('question');let SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return toast('Speech recognition is unavailable in this browser');let r=new SR();r.lang='en-US';r.onstart=()=>toast('Listening…');r.onresult=e=>{target.value=e.results[0][0].transcript};r.onerror=()=>toast('Microphone unavailable or permission denied');try{r.start()}catch{toast('Could not start microphone')}}
const templates={
Python:{
Fibonacci:'def fibonacci(n):\n    if n < 0:\n        raise ValueError("n must be nonnegative")\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a',
LCM:'from math import gcd\n\ndef lcm(a, b):\n    return abs(a // gcd(a, b) * b) if a and b else 0',
Factorial:'def factorial(n):\n    if n < 0:\n        raise ValueError("n must be nonnegative")\n    result = 1\n    for i in range(2, n + 1):\n        result *= i\n    return result'},
JavaScript:{
Fibonacci:'function fibonacci(n) {\n  if (!Number.isSafeInteger(n) || n < 0) throw Error("Invalid n");\n  let a = 0, b = 1;\n  for (let i = 0; i < n; i++) [a, b] = [b, a + b];\n  return a;\n}',
LCM:'function lcm(a, b) {\n  let x = Math.abs(a), y = Math.abs(b);\n  while (y) [x, y] = [y, x % y];\n  return x ? Math.abs(a / x * b) : 0;\n}',
Factorial:'function factorial(n) {\n  if (!Number.isSafeInteger(n) || n < 0) throw Error("Invalid n");\n  let result = 1;\n  for (let i = 2; i <= n; i++) result *= i;\n  return result;\n}'},
'C++':{
Fibonacci:'#include <cstdint>\n\nstd::uint64_t fibonacci(unsigned n) {\n  std::uint64_t a = 0, b = 1;\n  for (unsigned i = 0; i < n; ++i) {\n    auto next = a + b;\n    a = b; b = next;\n  }\n  return a;\n}',
LCM:'#include <numeric>\n#include <cstdlib>\n\nlong long lcm_value(long long a, long long b) {\n  if (!a || !b) return 0;\n  return std::abs(a / std::gcd(a, b) * b);\n}',
Factorial:'unsigned long long factorial(unsigned n) {\n  unsigned long long result = 1;\n  for (unsigned i = 2; i <= n; ++i) result *= i;\n  return result;\n}'},
Java:{
Fibonacci:'static long fibonacci(int n) {\n  if (n < 0) throw new IllegalArgumentException();\n  long a = 0, b = 1;\n  for (int i = 0; i < n; i++) {\n    long next = a + b; a = b; b = next;\n  }\n  return a;\n}',
LCM:'static long lcm(long a, long b) {\n  long x = Math.abs(a), y = Math.abs(b);\n  while (y != 0) { long t = x % y; x = y; y = t; }\n  return x == 0 ? 0 : Math.abs(a / x * b);\n}',
Factorial:'static long factorial(int n) {\n  if (n < 0) throw new IllegalArgumentException();\n  long result = 1;\n  for (int i = 2; i <= n; i++) result *= i;\n  return result;\n}'}
};
function translate(a){let [o,l,r]=a;let prefix={Python:'math.',JavaScript:'Math.',Java:'Math.','C++':'std::'}[lang];if(o==='n')return ['Java','C++'].includes(lang)&&/^[0-9]+$/.test(String(l))?l+'.0':String(l);if(o==='v')return l==='x'?'x':l==='pi'?({Python:'math.pi',JavaScript:'Math.PI',Java:'Math.PI','C++':'std::acos(-1)'})[lang]:({Python:'math.e',JavaScript:'Math.E',Java:'Math.E','C++':'std::exp(1.0)'})[lang];if(o==='neg')return '(-'+translate(l)+')';if(o==='^')return lang==='Python'?'('+translate(l)+' ** '+translate(r)+')':prefix+'pow('+translate(l)+', '+translate(r)+')';if(r)return '('+translate(l)+' '+o+' '+translate(r)+')';let fn=o==='ln'?'log':o==='log'?'log10':o;if(o==='abs'&&lang==='Python')return 'abs('+translate(l)+')';return prefix+fn+'('+translate(l)+')'}
function polynomial(a){
let [o,l,r]=a;if(o==='n')return [l];if(o==='v')return l==='x'?[0,1]:[ev(a,0)];
if(o==='neg')return polynomial(l).map(n=>-n);
let p=polynomial(l),q=r?polynomial(r):null;
if(o==='+'||o==='-'){let n=Math.max(p.length,q.length);return Array.from({length:n},(_,i)=>(p[i]||0)+(o==='+'?1:-1)*(q[i]||0))}
if(o==='*'){if(p.length+q.length>12)throw Error('Degree too high');let out=Array(p.length+q.length-1).fill(0);p.forEach((x,i)=>q.forEach((y,j)=>out[i+j]+=x*y));return out}
if(o==='/'&&q.length===1&&q[0])return p.map(x=>x/q[0]);
if(o==='^'&&q.length===1&&Number.isInteger(q[0])&&q[0]>=0&&q[0]<=8){let out=[1];for(let k=0;k<q[0];k++){if(out.length+p.length>12)throw Error('Degree too high');let t=Array(out.length+p.length-1).fill(0);out.forEach((x,i)=>p.forEach((y,j)=>t[i+j]+=x*y));out=t}return out}
throw Error('Use a polynomial equation')}
function equation(raw){let sides=raw.split('=');if(sides.length!==2)throw Error('Use an equation with one =');let p=polynomial(['-',parse(sides[0]),parse(sides[1])]);while(p.length>1&&Math.abs(p.at(-1))<1e-12)p.pop();if(p.length===1)return p[0]?'No solution':'All real x';if(p.length===2)return 'x = '+pretty(-p[0]/p[1]);if(p.length===3){let [c,b,a]=p,d=b*b-4*a*c;if(d<0)return 'No real solutions';return 'x = '+pretty((-b+Math.sqrt(d))/(2*a))+' or '+pretty((-b-Math.sqrt(d))/(2*a))}throw Error('Equation solver supports degree 2 or less')}
function plot(){
try{let a=parse(expr);let canvas=document.createElement('canvas');canvas.width=600;canvas.height=260;canvas.style.cssText='width:100%;height:auto;background:#f8f7ff;border-radius:12px;margin-top:12px';let old=$('plotcanvas');if(old)old.remove();canvas.id='plotcanvas';$('keyarea').appendChild(canvas);let c=canvas.getContext('2d'),w=600,h=260,scale=22;c.strokeStyle='#e1def1';c.lineWidth=1;for(let x=w/2%scale;x<w;x+=scale){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}for(let y=h/2%scale;y<h;y+=scale){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}c.strokeStyle='#77718d';c.beginPath();c.moveTo(0,h/2);c.lineTo(w,h/2);c.moveTo(w/2,0);c.lineTo(w/2,h);c.stroke();c.strokeStyle='#6551d9';c.lineWidth=2.5;c.beginPath();let prev=null;for(let px=0;px<w;px++){let y=h/2-ev(a,(px-w/2)/scale)*scale;if(!Number.isFinite(y)||Math.abs(y)>h*4){prev=null;continue}if(prev===null||Math.abs(y-prev)>h)c.moveTo(px,y);else c.lineTo(px,y);prev=y}c.stroke()}catch(e){toast(e.message)}}



// The search index describes the resource. Only the selected entry is displayed.
const topics=[
['taylor','Taylor’s theorem','Calculus','∑',0,'taylor series approximation expansion remainder polynomial maclaurin','A Taylor polynomial uses the value and derivatives of a function at a point a to approximate nearby values. If f has n + 1 continuous derivatives between a and x, the error has the Lagrange form below.','Pₙ(x) = ∑ₖ₌₀ⁿ f⁽ᵏ⁾(a)(x − a)ᵏ / k!\nf(x) − Pₙ(x) = f⁽ⁿ⁺¹⁾(ξ)(x − a)ⁿ⁺¹ / (n + 1)!','For eˣ around 0, every derivative at 0 is 1. At x = 0.1 the quadratic approximation gives 1 + 0.1 + 0.005 = 1.105. The remainder uses a point ξ between 0 and 0.1.','maclaurin lagrange'],
['lagrange','Lagrange’s mean value theorem','Calculus','f′',1,'lmvt mvt mean slope tangent derivative lagranges','If f is continuous on [a, b] and differentiable on (a, b), with a < b, there is at least one point c between a and b where the tangent slope equals the average slope.','f′(c) = (f(b) − f(a)) / (b − a)','Take f(x) = x² on [0, 2]. The average slope is (4 − 0) / 2 = 2. Solving 2c = 2 gives c = 1.','rolle derivatives'],
['eigen','Eigenvalues and eigenvectors','Linear algebra','λ',2,'matrix matrices characteristic equation eigen vector value','A square matrix A maps a nonzero eigenvector v to a scalar multiple of itself. Solve the characteristic equation for the possible scale factors λ, then find nonzero solutions of (A − λI)v = 0.','Av = λv      •      det(A − λI) = 0','For A = diag(2, 3), the characteristic equation is (2 − λ)(3 − λ) = 0. The corresponding eigenvectors include (1, 0) and (0, 1), respectively.','det rank'],
['parts','Integration by parts','Calculus','∫',3,'integrals antiderivative product rule ilate','Split the integrand into a factor u that gets simpler when differentiated and a factor dv that is easy to integrate. This follows from integrating the product rule.','∫ u dv = uv − ∫ v du','For ∫ x eˣ dx, take u = x and dv = eˣ dx. Then du = dx and v = eˣ, so the answer is x eˣ − eˣ + C.','fundamental product'],
['bayes','Bayes’ theorem','Probability','P',4,'bayes rule conditional posterior statistics','Use new evidence B to update the probability of A. This formula requires P(B) > 0.','P(A | B) = P(B | A) P(A) / P(B)','If P(A) = 0.2, P(B | A) = 0.6 and P(B) = 0.3, then P(A | B) = 0.12 / 0.3 = 0.4.','conditional binomial'],
['quadratic','Quadratic formula','Algebra','x²',5,'roots parabola equations discriminant polynomial','For a quadratic ax² + bx + c = 0 with a ≠ 0, the discriminant b² − 4ac determines the number of distinct real roots. Positive gives two, zero gives one and negative gives none.','x = (−b ± √(b² − 4ac)) / (2a)','For x² − 5x + 6 = 0, the discriminant is 25 − 24 = 1. The roots are (5 ± 1) / 2, or 2 and 3.','binomial logs'],
['rolle','Rolle’s theorem','Calculus','f′',1,'rolles zero derivative stationary point mean value','A function continuous on [a, b] and differentiable on (a, b) with equal endpoint values has a horizontal tangent somewhere inside.','f(a) = f(b)   ⇒   f′(c) = 0 for some c ∈ (a, b)','For f(x) = x² − 1 on [−1, 1], both endpoints give 0. The derivative 2x vanishes at x = 0.','lagrange derivatives'],
['maclaurin','Maclaurin series','Calculus','∑',0,'taylor expansion polynomial power series','A Maclaurin series is a Taylor series centered at zero. It represents f where the Taylor remainder tends to zero.','f(x) = f(0) + f′(0)x + f″(0)x²/2! + …','For sin x the nonzero terms begin x − x³/6 + x⁵/120. The cubic approximation at 0.1 radians gives about 0.0998333.','taylor limits'],
['rank','Rank–nullity theorem','Linear algebra','A',2,'kernel dimension matrices linear map','For a linear map T on a finite-dimensional domain V, the dimensions of the image and kernel add up to the dimension of V.','dim V = rank T + nullity T','A matrix with 5 columns and 3 pivots has rank 3 and nullity 2.','eigen det'],
['fundamental','Fundamental theorem of calculus','Calculus','∫',3,'ftc integrals derivative definite integration','If f is continuous on [a, b], accumulating area from a gives an antiderivative. Any antiderivative F can be used to evaluate the definite integral.','∫ₐᵇ f(x) dx = F(b) − F(a)     where F′ = f','For f(x) = 2x, use F(x) = x². The integral from 1 to 3 is 9 − 1 = 8.','parts derivatives'],
['det','Matrix determinant','Linear algebra','det',2,'matrices inverse singular 2x2','The determinant of a square matrix measures signed volume scaling. A square matrix has an inverse precisely when its determinant is nonzero.','det [[a, b], [c, d]] = ad − bc','For [[1, 2], [3, 4]], the determinant is 4 − 6 = −2. The inverse exists.','eigen rank'],
['product','Product rule','Calculus','uv',1,'derivatives differentiation multiplication','Differentiate one factor at a time, leaving the other unchanged, and add the two products.','(uv)′ = u′v + uv′','For x² sin x, the derivative is 2x sin x + x² cos x.','chain parts'],
['chain','Chain rule','Calculus','f′',1,'derivatives differentiation composition composite function','For a composite function, evaluate the derivative of the outer function at the inner function and multiply by the derivative of the inner function.','(f(g(x)))′ = f′(g(x)) g′(x)','For sin(x²), the outer derivative gives cos(x²). Multiply by 2x to obtain 2x cos(x²).','product derivatives'],
['derivatives','Derivatives and the power rule','Calculus','dx',1,'differentiation gradient slope functions','The derivative measures instantaneous rate of change. In the power rule, bring down the exponent and reduce the power by one, where the derivative exists.','d(xⁿ)/dx = n xⁿ⁻¹','The derivative of 3x⁴ is 3 × 4x³ = 12x³. At x = 2 the slope is 96.','chain product'],
['limits','Limits and continuity','Calculus','lim',0,'approach function continuous','A two-sided limit exists when both one-sided limits agree. For continuity at a, this common value must equal f(a).','limₓ→ₐ f(x) = f(a)    for f continuous at a','For x ≠ 1, (x² − 1)/(x − 1) = x + 1. The limit at 1 is 2 even though the original expression is undefined there.','hospital derivatives'],
['hospital','L’Hôpital’s rule','Calculus','lim',0,'lhopital l hospital limit indeterminate','For a 0/0 or ∞/∞ form, suppose both functions are differentiable near the limit point, except possibly there, and g′ is nonzero nearby. If the derivative ratio has a limit, it gives the original limit.','lim f(x)/g(x) = lim f′(x)/g′(x)','As x tends to 0, sin x / x has form 0/0. The derivative ratio is cos x / 1, so the limit is 1.','limits derivatives'],
['conditional','Conditional probability','Probability','P',4,'events independent statistics','Restrict the sample space to event B. Divide the probability that A and B both occur by the probability of B, assuming P(B) > 0.','P(A | B) = P(A ∩ B) / P(B)','On a fair die, given an even outcome, the possibilities are 2, 4 and 6. The probability of a 6 is 1/3.','bayes binomial'],
['binomial','Binomial theorem','Algebra','aⁿ',5,'combination expansion coefficients pascal triangle','Expand a sum raised to a nonnegative integer power n. The coefficient of aⁿ⁻ᵏbᵏ counts ways of choosing k factors to contribute b.','(a + b)ⁿ = ∑ₖ₌₀ⁿ C(n, k) aⁿ⁻ᵏ bᵏ','For n = 3 the coefficients are 1, 3, 3, 1, giving a³ + 3a²b + 3ab² + b³.','quadratic taylor'],
['logs','Logarithm rules','Algebra','log',5,'log natural ln exponential functions','For positive arguments and a fixed positive base other than 1, logarithms turn products into sums and powers into factors.','log(xy) = log x + log y\nlog(xʳ) = r log x','In base 10, log(100 × 10) = 2 + 1 = 3.','quadratic derivatives'],
['trig','Trigonometric identities','Trigonometry','sin',1,'sine cosine tangent trigonometry pythagorean','On the unit circle the coordinates are cos θ and sin θ. The Pythagorean theorem gives their sum of squares.','sin²θ + cos²θ = 1     •     tan θ = sin θ / cos θ when cos θ ≠ 0','If sin θ = 3/5 and θ is acute, cos θ = √(1 − 9/25) = 4/5.','limits derivatives']
].map(([id,title,topic,mark,tone,aliases,body,formula,example,links])=>({id,title,topic,mark,tone,aliases,body,formula,example,links}))
const algorithms=[
['Fibonacci','Fibonacci sequence','Sequences','Fₙ',0,'fib fibonacci series fibonnaci recursion','Start with 0 and 1. Add consecutive terms to get the next one. The index starts at zero.','n = 10 gives 55','O(n)','Factorial Power'],
['LCM','Least common multiple (LCM)','Number theory','ab',1,'lcm lowest common multiple','Divide one number by the GCD before multiplying by the other. If either input is zero, return zero.','12 and 18 give 36','O(log min(a, b)) for positive inputs','GCD Prime'],
['GCD','Greatest common divisor (GCD)','Number theory','%',2,'highest common factor hcf euclid euclidean gcd','Repeatedly replace the pair with the second number and the remainder. Stop when the remainder is zero.','48 and 18 give 6','O(log min(a, b)) for positive inputs','LCM Prime'],
['Factorial','Factorial','Combinatorics','n!',3,'product permutation n factorial','Multiply the integers from 2 through n. For 0 and 1 the empty product is 1.','5! = 120','O(n)','Fibonacci Power'],
['Prime','Prime number check','Number theory','p',4,'primality isprime trial division','Test possible divisors up to the square root of n. A composite number always has a factor in this range.','29 is prime, 21 is composite','O(√n)','GCD LCM'],
['Binary','Binary search','Searching','01',5,'binary search sorted array bisection','Start with an ascending sorted array. Compare the middle element and discard the half that cannot contain the target. Return −1 if absent.','Searching [2, 4, 8] for 8 gives index 2','O(log n)','Linear Bubble'],
['Linear','Linear search','Searching','i',5,'array sequential find','Check each element in order and return the first matching index, or −1.','Searching [8, 1, 4] for 1 gives index 1','O(n)','Binary Bubble'],
['Bubble','Bubble sort','Sorting','aᵢ',0,'sorting array swap ascending','Compare adjacent elements and swap them if they are out of order. The largest remaining element moves to the end of each pass. This modifies the array in place.','[4, 2, 3] becomes [2, 3, 4]','O(n²)','Insertion Binary'],
['Insertion','Insertion sort','Sorting','aᵢ',2,'sorting array ascending','Build a sorted prefix by inserting each new element into its correct position. The array is modified in place.','[7, 4, 1] becomes [1, 4, 7]','O(n²) worst case','Bubble Binary'],
['Power','Integer power','Arithmetic','xⁿ',3,'exponent exponentiation repeated multiplication','Multiply a running product by x exactly n times for a nonnegative integer exponent.','2 raised to 8 gives 256','O(n)','Factorial Fibonacci'],
['Sum','Sum of digits','Arithmetic','∑',0,'digit sum decimal','Accumulate the last digit and remove it by integer division. Use a nonnegative integer.','1234 gives 10','O(log n) for n > 1','Reverse Power'],
['Reverse','Reverse an integer','Arithmetic','21',1,'digits reverse number palindrome','Extract each last digit and append it to the result. Use nonnegative integers.','1230 gives 321','O(log n) for n > 1','Sum Power']
].map(([id,title,topic,mark,tone,aliases,body,example,time,links])=>({id,title,topic,mark,tone,aliases,body,example,time,links}))
const extraCode={
GCD:['def gcd(a, b):\n    a, b = abs(a), abs(b)\n    while b:\n        a, b = b, a % b\n    return a','gcd','a, b','while (b != 0) {\n    @ t = a % b;\n    a = b;\n    b = t;\n  }\n  return a < 0 ? -a : a;'],
Power:['def power(x, n):\n    if n < 0:\n        raise ValueError("Use a nonnegative exponent")\n    result = 1\n    for _ in range(n):\n        result *= x\n    return result','power','x, n','@ result = 1;\n  for (@ i = 0; i < n; i++) result *= x;\n  return result;'],
Prime:['def is_prime(n):\n    if n < 2:\n        return False\n    i = 2\n    while i * i <= n:\n        if n % i == 0:\n            return False\n        i += 1\n    return True','isPrime','n','if (n < 2) return false;\n  for (@ i = 2; i <= n / i; i++) {\n    if (n % i == 0) return false;\n  }\n  return true;'],
Sum:['def digit_sum(n):\n    result = 0\n    while n > 0:\n        result += n % 10\n        n //= 10\n    return result','digitSum','n','@ result = 0;\n  while (n > 0) {\n    result += n % 10;\n    n = n / 10;\n  }\n  return result;'],
Reverse:['def reverse_integer(n):\n    result = 0\n    while n > 0:\n        result = 10 * result + n % 10\n        n //= 10\n    return result','reverseInteger','n','@ result = 0;\n  while (n > 0) {\n    result = result * 10 + n % 10;\n    n = n / 10;\n  }\n  return result;'],
Binary:['def binary_search(a, target):\n    lo, hi = 0, len(a) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if a[mid] == target:\n            return mid\n        if a[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1','binarySearch','array','@ lo = 0, hi = SIZE - 1;\n  while (lo <= hi) {\n    @ mid = lo + (hi - lo) / 2;\n    if (a[mid] == target) return mid;\n    if (a[mid] < target) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;'],
Linear:['def linear_search(a, target):\n    for i, value in enumerate(a):\n        if value == target:\n            return i\n    return -1','linearSearch','array','for (@ i = 0; i < SIZE; i++) {\n    if (a[i] == target) return i;\n  }\n  return -1;'],
Bubble:['def bubble_sort(a):\n    for end in range(len(a) - 1, 0, -1):\n        for i in range(end):\n            if a[i] > a[i + 1]:\n                a[i], a[i + 1] = a[i + 1], a[i]','bubbleSort','array','for (@ end = SIZE - 1; end > 0; end--) {\n    for (@ i = 0; i < end; i++) {\n      if (a[i] > a[i + 1]) {\n        @ t = a[i];\n        a[i] = a[i + 1];\n        a[i + 1] = t;\n      }\n    }\n  }'],
Insertion:['def insertion_sort(a):\n    for i in range(1, len(a)):\n        value = a[i]\n        j = i\n        while j > 0 and a[j - 1] > value:\n            a[j] = a[j - 1]\n            j -= 1\n        a[j] = value','insertionSort','array','for (@ i = 1; i < SIZE; i++) {\n    @ value = a[i], j = i;\n    while (j > 0 && a[j - 1] > value) {\n      a[j] = a[j - 1];\n      j--;\n    }\n    a[j] = value;\n  }']
}
function snippet(id,l){
 if(templates[l][id])return templates[l][id]
 let [py,name,args,body]=extraCode[id]
 if(l==='Python')return py
 const js=l==='JavaScript',cpp=l==='C++',array=args==='array',sort=name.endsWith('Sort')
 const t=js?'let':array?'int':cpp?'long long':'long'
 let ret=sort?'void':id==='Prime'?(cpp?'bool':'boolean'):t
 let params=array?(js?'a':cpp?'std::vector<int>& a':'int[] a')+(sort?'':js?', target':', int target'):args.split(', ').map(x=>js?x:t+' '+x).join(', ')
 let prefix=js?'function ':cpp?(array?'#include <vector>\n\n':'')+ret+' ':'static '+ret+' '
 body=body.replaceAll('@',t).replace('SIZE',cpp?'static_cast<int>(a.size())':'a.length')
 if(js)body=body.replace('n = n / 10','n = Math.floor(n / 10)').replace('lo + (hi - lo) / 2','lo + Math.floor((hi - lo) / 2)')
 return prefix+name+'('+params+') {\n  '+body+'\n}'
}

Object.assign(paths,{
 notes:'<path d="M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15"/>',
 calc:'<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 6h8v3H8zM8 13h.2m3.8 0h.2m3.8 0v5M8 17.5h.2m3.8 0h.2"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 moon:'<path d="M21 13a9 9 0 1 1-10-10 7.5 7.5 0 0 0 10 10Z"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 star:'<path d="m12 2.5 3 6.2 6.9 1-5 4.8 1.2 6.8L12 18l-6.1 3.3L7 14.5 2.1 9.7l6.9-1Z"/>',
 popular:'<path d="M12 22a8 8 0 0 0 8-8c0-5-4-9-9-12 1 4-.5 6-2.5 8Q7 9 6 7q-2 3-2 7a8 8 0 0 0 8 8Z"/><path d="M12 22a3.5 3.5 0 0 0 3.5-3.5q0-3-3.5-6-3.5 4-3.5 6A3.5 3.5 0 0 0 12 22Z"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6v6h6M8 12h8m-8 4h7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1"/>',
 down:'<path d="m6 9 6 6 6-6"/>',save:'<path d="M6 3h12v18l-6-4-6 4Z"/>'
})
const modal=$('modal'), main=$('content')
let page='notes', lang=read('cb-lang','Python'), dark=read('cb-dark',false)
let notes=read('cb-notes',[]),history=read('cb-history',[]),stars=read('cb-stars-v2',{})
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8)
notes.forEach(n=>{if(!n.id)n.id='mine-'+uid()})
if(notes.length)save('cb-notes',notes)
if(!Object.keys(templates).includes(lang))lang='Python'
const views={notes:{tab:'Popular'},code:{tab:'Popular'}}
const pages=[['calc','Calculator'],['notes','Math Notes'],['code','Code Studio'],['library','Library']]
const bind=(selector,fn,root=document)=>root.querySelectorAll(selector).forEach(b=>b.onclick=()=>fn(b))
const ib=(id,label,i)=>`<button class="icon" id="${id}" title="${label}" aria-label="${label}">${icon(i)}</button>`
const select=(id,items,current,label)=>`<span class="langwrap"><select id="${id}" aria-label="${label}">${items.map(v=>`<option ${v===current?'selected':''}>${v}</option>`).join('')}</select>${icon('down')}</span>`
function theme(){document.body.classList.toggle('dark',dark);$('theme').innerHTML=icon(dark?'sun':'moon')}
$('theme').onclick=()=>{dark=!dark;theme();save('cb-dark',dark)}
$('historyBtn').innerHTML=icon('hist')
$('historyBtn').onclick=showHistory
function popup(title,html){
 modal.innerHTML=`<div class="between"><h2>${esc(title)}</h2>${ib('dismiss','Close','close')}</div>${html}`
 $('dismiss').onclick=()=>modal.close()
 if(!modal.open)modal.showModal()
}
function go(key){
 page=key
 main.classList.toggle('reading',false)
 $('nav').innerHTML=pages.map(([id,name])=>`<button class="${id===page?'active':''}" ${id===page?'aria-current="page"':''} data-page="${id}">${icon(id)}${name}</button>`).join('')
 bind('[data-page]',b=>go(b.dataset.page))
 document.title=pages.find(p=>p[0]===key)[1]+' · CalcBuddy'
 if(page==='calc')calculator()
 else if(page==='library')openLibrary()
 else libraryPage()
 window.scrollTo(0,0)
 if(typeof placeChat==="function")placeChat()
}
const isCode=()=>page==='code'
const view=()=>views[page]
const personal=()=>notes.map(n=>({...n,mine:true,tone:2,aliases:n.body}))
const entries=()=>isCode()?algorithms:[...topics,...personal()]
const starKey=id=>page+'/'+id
const saved=id=>stars[starKey(id)]
const bookmarks=()=>Object.entries(stars).filter(([k])=>k.startsWith(page+'/')).map(([,v])=>v).reverse()
const findItem=id=>saved(id)||entries().find(x=>x.id===id)
function libraryPage(){
 const code=isCode()
 main.innerHTML=`<section class="hero ${code?'code':''}"><div class="heroCopy"><h1>${code?'Code Studio':'Math Notes'}</h1>
 <p>${code?'Find an algorithm and choose your language.':'Find theorems, formulas, and concepts.'}</p>
 <div class="searchWrap"><div class="search">${icon('search')}
 <input id="search" type="text" role="combobox" aria-label="${code?'Search algorithms':'Search math notes'}" aria-autocomplete="list" aria-expanded="false" aria-controls="matches" autocomplete="off" placeholder="${code?'Search algorithms, e.g. Fibonacci':'Search topics, e.g. Taylor’s theorem'}">
 <kbd id="slash">/</kbd>${ib('reset','Clear search','close')}</div>
 <div id="matches" class="suggestions" role="listbox" hidden></div></div></div>${$('art').innerHTML}</section>
 <div class="tools"><div id="tabs" class="tabs"></div>${code?select('lang',Object.keys(templates),lang,'Programming language'):'<button class="primary" id="newNote">'+icon('plus')+'New note</button>'}</div>
 <section id="results" aria-live="polite"></section>`
 if(code)$('lang').onchange=e=>{
   lang=e.target.value;save('cb-lang',lang)
   const x=view().item
   if(x&&saved(x.id)){saved(x.id).language=lang;save('cb-stars-v2',stars)}
   const showFormula=$('out')&&!$('out').hidden
   display()
   if(showFormula)$('convert').requestSubmit()
 }
 else $('newNote').onclick=()=>editNote()
 setupSearch()
 display()
}
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'').replace(/[^a-z0-9\u0080-\uffff]+/g,' ').trim()}
function matchesFor(query){
 const q=norm(query)
 if(!query.trim())return entries().slice(0,6)
 if(!q)return []
 return entries().map(x=>{
   const t=norm(x.title),meta=norm(x.topic+' '+(x.aliases||'')),all=t+' '+meta
   let rank=t===q?0:t.startsWith(q)?1:t.includes(q)?2:meta.includes(q)?3:q.split(' ').every(w=>all.includes(w))?4:5
   if(rank===5&&q.length>=4&&!q.includes(' ')&&all.split(' ').some(w=>w.length>=q.length-1&&[...q].some((_,j)=>w.startsWith(q.slice(0,j)+q.slice(j+1)))))rank=4
   return {x,rank}
 }).filter(v=>v.rank<5).sort((a,b)=>a.rank-b.rank).map(v=>v.x)
}
function hideMatches(){
 const list=$('matches')
 if(!list)return
 list.hidden=true;$('search').setAttribute('aria-expanded','false');$('search').removeAttribute('aria-activedescendant')
}
function resetSearch(){
 $('search').value='';$('reset').hidden=true;$('slash').hidden=false;hideMatches()
}
function setupSearch(){
 const box=$('search'),list=$('matches')
 let active=-1,options=[]
 resetSearch()
 function highlight(){
  Array.from(list.children).forEach((el,i)=>el.setAttribute('aria-selected',String(i===active)))
  if(active>=0){box.setAttribute('aria-activedescendant','match-'+active);list.children[active].scrollIntoView({block:'nearest'})}
  else box.removeAttribute('aria-activedescendant')
 }
 function suggest(){
  $('reset').hidden=!box.value;$('slash').hidden=!!box.value
  options=matchesFor(box.value)
  active=-1
  list.innerHTML=options.map((x,i)=>`<div role="option" data-option="${i}" id="match-${i}">${icon(saved(x.id)?'star':isCode()?'code':'file')}<span>${esc(x.title)}</span><small>${esc(x.topic)}</small></div>`).join('')||`<p>No matches. Try ${isCode()?'“sort” or “LCM”.':'“calculus” or “matrix”.'}</p>`
  list.hidden=false;box.setAttribute('aria-expanded','true');highlight()
  bind('[data-option]',b=>choose(options[+b.dataset.option].id),list)
 }
 box.oninput=suggest;box.onfocus=suggest;box.onclick=()=>{if(list.hidden)suggest()}
 box.onkeydown=e=>{
  if(e.key==='Escape'){hideMatches();return}
  if(!['ArrowUp','ArrowDown','Enter'].includes(e.key))return
  e.preventDefault()
  if(list.hidden)suggest()
  if(!options.length)return
  if(e.key==='Enter')return choose(options[Math.max(0,active)].id)
  active=e.key==='ArrowDown'?(active+1)%options.length:active<=0?options.length-1:active-1;highlight()
 }
 $('reset').onclick=()=>{resetSearch();box.focus()}
 box.onblur=()=>setTimeout(()=>{if(document.activeElement!==box)hideMatches()},160)
 list.onmousedown=e=>e.preventDefault()
}
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!modal.open&&$('search')&&!e.target.matches('input,textarea,select')){e.preventDefault();$('search').focus()}
})
function choose(id){
 const item=findItem(id)
 if(!item)return
 if(isCode()&&item.language){lang=item.language;$('lang').value=lang;save('cb-lang',lang)}
 if(view().tab==='Formula')view().tab='Popular'
 view().item=item;resetSearch();$('search').blur();display()
 window.scrollTo(0,0)
}
function glyph(x){return `<span aria-hidden="true" class="glyph gly${x.tone} ${x.mark?.length>2?'wide':''}">${x.mine?icon('file'):esc(x.mark)}</span>`}
function starButton(x){
 const active=!!saved(x.id),label=(active?'Unstar ':'Star ')+esc(x.title)
 return `<button class="star icon ${active?'on':''}" data-star="${esc(x.id)}" aria-label="${label}" title="${label}" aria-pressed="${active}">${icon('star')}</button>`
}
function cards(items){
 return '<div class="grid">'+items.map(x=>`<article class="entry"><button class="open" data-open="${esc(x.id)}">${glyph(x)}<span><strong>${esc(x.title)}</strong><small>${esc(x.topic)}${isCode()&&view().tab==='Starred'&&x.language?' · '+esc(x.language):''}</small></span></button>${starButton(x)}</article>`).join('')+'</div>'
}
function display(){
 const {tab,item}=view(),code=isCode()
 main.classList.toggle('reading',!!item)
 const tabs=[['Popular','popular'],['Starred','star'],code?['Formula','code']:['My notes','file']]
 $('tabs').innerHTML=tabs.map(([label,i])=>`<button data-tab="${label}" class="${label===tab?'active':''}" aria-pressed="${label===tab}">${icon(i)}${label}</button>`).join('')
 bind('[data-tab]',b=>{view().item=null;view().tab=b.dataset.tab;resetSearch();display()})
 let html
 if(item)html=detail(item)
 else if(tab==='Formula')html=formulaUI()
 else{
   let rows=tab==='Starred'?bookmarks():tab==='Popular'?entries().slice(0,6):personal().reverse()
   html=rows.length?cards(rows):`<div class="panel empty">${icon(tab==='Starred'?'star':'file')}<h3>${tab==='Starred'?'Nothing starred yet':'Your notebook is empty'}</h3><p class="sub">${tab==='Starred'?'Tap the star beside '+(code?'an algorithm':'a note')+' to save it here on this device.':'Use New note or save a calculation to start.'}</p></div>`
 }
 $('results').innerHTML=html
 if($('convert'))bindFormula()
 if($('copycode'))$('copycode').onclick=()=>copy($('codeout').textContent)
 if($('edit'))$('edit').onclick=()=>editNote(item)
 if($('remove'))$('remove').onclick=()=>removeNote(item)
 if($('leave'))$('leave').onclick=()=>{view().item=null;display();window.scrollTo(0,0)}
 bind('[data-open]',b=>choose(b.dataset.open))
 bind('[data-star]',b=>{
   let id=b.dataset.star,key=starKey(id),x=findItem(id)
   if(saved(id)){delete stars[key];toast('Removed from Starred')}
   else{
     stars[key]=code?{...x,language:lang,code:Object.fromEntries(Object.keys(templates).map(l=>[l,snippet(id,l)]))}:{...x}
     toast('Starred on this device')
   }
   save('cb-stars-v2',stars)
   if(item?.id===id)view().item=findItem(id)
   display()
   Array.from(document.querySelectorAll('[data-star]')).find(el=>el.dataset.star===id)?.focus({preventScroll:true})
 })
}
function detail(x){
 const code=isCode()
 const related=x.links?x.links.split(' ').map(findItem).filter(Boolean):topics.filter(n=>norm(n.topic)===norm(x.topic)).slice(0,2)
 let content=`<p>${esc(x.body)}</p>`
 if(code){
   let text=x.code?.[lang]||snippet(x.id,lang)
   content+=`<pre><code id="codeout">${esc(text).replace(/\b(def|return|let|function|while|if|else|for|in|int|static|double|unsigned|long|void|bool|boolean|from|import|throw|raise|auto)\b/g,'<b>$1</b>')}</code></pre>
   <div class="between"><button class="secondary" id="copycode">${icon('copy')}Copy code</button><small>${lang} · ${esc(x.time)}</small></div>
   <small>Use inputs and results within the language’s numeric range.${lang==='Java'?' Place the method inside a class.':''}</small>`
 }else if(x.formula)content+='<div class="formula">'+esc(x.formula)+'</div>'
 if(x.example)content+='<h3>Example</h3><p>'+esc(x.example)+'</p>'
 if(x.mine)content+='<div class="row related"><button id="edit" class="secondary">Edit note</button><button id="remove" class="secondary">Delete</button></div>'
 return `<article class="panel detail"><div class="between"><div class="line">${glyph(x)}<div><div class="label">${esc(x.topic)}</div><h2>${esc(x.title)}</h2></div></div><div class="actions">${starButton(x)}${ib('leave','Close details','close')}</div></div>${content}</article>`+(related.length?'<h3 class="related">Related '+(code?'algorithms':'notes')+'</h3>'+cards(related):'')
}
function editNote(x={}){
 popup(x.id?'Edit note':'New note',`<form id="editor">
 <label>Title<input required id="ntitle" maxlength="140" value="${esc(x.title||'')}" placeholder="Integration by parts"></label>
 <label>Subject<input id="subject" maxlength="60" value="${esc(x.topic||'')}" placeholder="Calculus"></label>
 <label>Notes<textarea id="body" required rows="6" placeholder="Write a formula or worked example…">${esc(x.body||'')}</textarea></label>
 <button class="primary">Save note</button></form>`)
 $('editor').onsubmit=e=>{
   e.preventDefault()
   let row={id:x.id||'mine-'+uid(),title:$('ntitle').value.trim(),topic:$('subject').value.trim()||'Personal',body:$('body').value.trim()}
   if(!row.body||!row.title){$('ntitle').value=row.title;$('body').value=row.body;$('editor').reportValidity();return}
   if(x.id)notes=notes.map(n=>n.id===x.id?row:n);else notes.push(row)
   if(saved(row.id)){stars[starKey(row.id)]=personal().find(n=>n.id===row.id);save('cb-stars-v2',stars)}
   save('cb-notes',notes);modal.close();view().tab='My notes';choose(row.id)
 }
}
function removeNote(x){
 popup('Delete this note?',`<p>${esc(x.title)}</p><br><button class="primary" id="confirmDelete">Delete note</button>`)
 $('confirmDelete').onclick=()=>{
   notes=notes.filter(n=>n.id!==x.id);delete stars[starKey(x.id)]
   save('cb-notes',notes);save('cb-stars-v2',stars);modal.close();view().item=null;display()
 }
}
let formula='x^2 + sin(x)'
function formulaUI(){return `<form class="panel" id="convert"><label>Expression in x<input id="formula" value="${esc(formula)}" required></label><button class="primary">Convert to ${lang}</button><pre hidden id="out"></pre><button class="secondary" type="button" id="copyout" hidden>${icon('copy')}Copy code</button></form>`}
function bindFormula(){
 $('formula').oninput=e=>{formula=e.target.value;$('out').hidden=$('copyout').hidden=true}
 $('convert').onsubmit=e=>{
  e.preventDefault()
  try{const f=translate(parse(formula))
   $('out').textContent=lang==='Python'?'import math\n\ndef f(x):\n    return '+f:lang==='JavaScript'?'function f(x) {\n  return '+f+';\n}':lang==='Java'?'static double f(double x) {\n  return '+f+';\n}':'#include <cmath>\n\ndouble f(double x) {\n  return '+f+';\n}'
   $('out').hidden=$('copyout').hidden=false
  }catch(err){toast(err.message)}
 }
 $('copyout').onclick=()=>copy($('out').textContent)
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);toast('Copied')}
 catch{const field=document.createElement('textarea');field.value=text;document.body.append(field);field.select();const ok=document.execCommand('copy');field.remove();toast(ok?'Copied':'Select the code to copy it manually')}
}

let mode='Basic',expr='',answer='0',messages=[],last='',done=false
const mathText=s=>s.toLowerCase().replace(/\bsquared\b/g,'^2').replace(/\bcubed\b/g,'^3').replace(/\bplus\b/g,'+').replace(/\bminus\b/g,'-').replace(/\b(times|multiplied by)\b/g,'*').replace(/\bdivided by\b/g,'/').replace(/\bsine x\b/g,'sin(x)').replace(/\bcosine x\b/g,'cos(x)').trim()
function calculator(){
 main.innerHTML=`<div class="calcGrid"><section class="panel"><div class="between"><h1>Calculator</h1>${select('mode',['Basic','Scientific','Calculus','Matrix'],mode,'Calculator mode')}</div>
 <div class="display"><input id="expr" value="${esc(expr)}" aria-label="Expression" placeholder="Type a calculation" autocomplete="off"><output id="result" aria-live="polite"></output></div>
 <div id="extra"></div><div class="keys" id="keys"></div><div id="keyarea"></div>
 <div class="between" style="margin-top:16px"><button id="plot" class="secondary">${icon('graph')}Plot f(x)</button><button class="secondary" id="saveResult">${icon('save')}Save to notes</button></div></section>
 <div id="chatDock"></div></div>`
 paint()
 $('mode').onchange=e=>{mode=e.target.value;calculator()}
 $('expr').oninput=e=>{expr=e.target.value;done=false;answer='';paint()}
 $('expr').onkeydown=e=>{if(e.key==='Enter')key('=')}
 const keys=['AC','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','( )','=']
 $('keys').innerHTML=keys.map((k,i)=>`<button class="key ${k==='='?'equal':i<3||i%4===3?'op':''}" data-key="${k}" ${k==='⌫'?'aria-label="Backspace"':''}>${k}</button>`).join('')
 if(mode==='Scientific'||mode==='Calculus'){
  let funcs=mode==='Scientific'?['sin','cos','tan','π','√','ln','log','^','exp','x','e','Ans']:['x','^','sin','cos','d/dx','∫ dx','Limit','exp']
  $('extra').innerHTML='<div class="funcs">'+funcs.map(f=>`<button data-key="${f}">${f}</button>`).join('')+'</div><p class="sub">'+(mode==='Scientific'?'Angles are in radians.':'Enter a function, then choose an operation.')+'</p>'
 }
 if(mode==='Matrix'){
  $('keys').hidden=$('plot').hidden=true
  $('extra').innerHTML='<label>Matrix A<textarea id="ma">[[1, 2], [3, 4]]</textarea></label><label>Matrix B<textarea id="mb">[[2, 0], [1, 2]]</textarea></label><div class="row">'+['Add','Multiply','Determinant','Inverse'].map(s=>`<button class="secondary" data-matrix="${s}">${s}</button>`).join('')+'</div><p class="sub">Determinant and inverse use a 2 × 2 matrix A.</p>'
  bind('[data-matrix]',b=>{matrix(b.dataset.matrix);paint()})
 }
 bind('[data-key]',b=>key(b.dataset.key))
 $('plot').onclick=plot
 $('saveResult').onclick=()=>{
   if(!done||!expr)return toast('Calculate a result first')
   notes.push({id:'mine-'+uid(),title:expr,body:expr+'\nResult = '+answer,topic:'Calculation'})
   if(save('cb-notes',notes))toast('Saved in My notes')
 }
 if(typeof placeChat==='function')placeChat()
}
function paint(){
 $('result').textContent=answer;$('result').classList.toggle('long',answer.length>13)
}
function key(k){
 let input=$('expr')
 if(k==='AC'){expr='';answer='0';done=false;$('keyarea').innerHTML=''}
 else if(k==='⌫'){expr=expr.slice(0,-1);answer='';done=false}
 else if(['=','d/dx','∫ dx','Limit'].includes(k)){
  try{
   if(k==='=')answer=calculate(expr)
   else if(k==='d/dx')answer=fmt(simpl(diff(parse(expr))))
   else if(k==='∫ dx')answer=fmt(simpl(integ(parse(expr))))+' + C'
   else{
    let raw=prompt('Estimate the limit as x approaches','0')
    if(raw===null)return
    const t=Number(raw),a=parse(expr),l=ev(a,t-1e-6),r=ev(a,t+1e-6)
    if(!raw.trim()||!Number.isFinite(l+r)||Math.abs(l-r)>.001)throw Error('Limit estimate inconclusive')
    answer='≈ '+pretty((l+r)/2);k='Limit at '+t
   }
   record(k==='='?expr:k+' '+expr,answer,expr)
  }catch(e){toast(e.message);return}
 }else{
  if(done&&k!=='Ans'){expr=['+','−','×','÷','^','%'].includes(k)&&Number.isFinite(Number(answer))?answer:''}
  if(k==='( )')k=(expr.split('(').length>expr.split(')').length&&/[\dπxe%)]$/.test(expr))?')':'('
  if(k==='Ans'&&!last)return toast('No previous numeric answer')
  if(k==='Ans')k='('+last+')'
  if(['sin','cos','tan','ln','log','exp','√'].includes(k))k=(k==='√'?'sqrt':k)+'('
  expr+=k;done=false;answer=''
 }
 input.value=expr;paint()
}
function calculate(raw){
 if(raw.includes('='))return equation(raw)
 let a=parse(raw)
 if(/x/.test(raw.replaceAll('exp','')))throw Error('Enter an equation such as x^2 = 9, or use Plot f(x)')
 return pretty(ev(a,0))
}
function record(x,y,raw=x){
 done=true
 if(Number.isFinite(Number(y)))last=y
 history.unshift({expr:x,result:y,raw,date:new Date().toLocaleString()});history=history.slice(0,100);save('cb-history',history)
}
function showHistory(){
 popup('Calculation history',history.length?history.map((h,i)=>`<button class="listItem" data-history="${i}">${esc(h.expr)} = ${esc(h.result)}<small>${esc(h.date)}</small></button>`).join('')+'<button class="secondary" id="clearHistory">Clear history</button>':'<p class="sub">Your calculations will appear here.</p>')
 bind('[data-history]',b=>{let h=history[+b.dataset.history];expr=h.raw||h.expr;answer=h.result;done=true;modal.close();go('calc')})
 if($('clearHistory'))$('clearHistory').onclick=()=>{popup('Clear history?','<button class="primary" id="clearAll">Clear all calculations</button>');$('clearAll').onclick=()=>{history=[];save('cb-history',history);modal.close()}}
}
function showMessages(){
 $('messages').innerHTML=messages.map((s,i)=>`<div class="bubble ${i%2?'':'user'}">${esc(s)}</div>`).join('')
 $('messages').scrollTop=$('messages').scrollHeight
}
function ask(q){
 if(!q.trim())return
 let s=mathText(q.replace(/\?$/,'')),a
 try{
  if(/^(explain|tell me about)/.test(s)){
   const match=topics.find(n=>norm(n.title).includes(norm(s.replace(/^(explain|tell me about)\s+(the )?/,''))))
   if(!match)throw Error('Try searching for that topic in Math Notes.')
   a=match.title+'\n'+match.body+'\n'+match.formula
  }else{
   let raw=s.replace(/^(calculate|what is|solve|differentiate|derivative of|integrate)\s+/,'')
   if(/^(differentiate|derivative of)/.test(s))a=fmt(simpl(diff(parse(raw))))
   else if(/^integrate/.test(s))a=fmt(simpl(integ(parse(raw))))+' + C'
   else if(/\b(lcm|gcd)\b/.test(s)){
     let nums=s.match(/\d+/g)?.map(Number)
     if(nums?.length!==2||!nums.every(Number.isSafeInteger)||s.includes('.'))throw Error('Use two whole numbers')
     const [m,n]=nums,gcd=(a,b)=>b?gcd(b,a%b):a,g=gcd(m,n)
     a=String(s.includes('lcm')?(g?m/g*n:0):g)
   }else a=calculate(raw)
   if(page==='calc'){answer=a;expr=raw;record(q,a,raw);$('expr').value=expr;paint()}
  }
 }catch(e){a=e.message+'. Try one of the examples above.'}
 messages.push(q,a);showMessages();$('question').value='';if($('examples'))$('examples').hidden=true
}
theme()

