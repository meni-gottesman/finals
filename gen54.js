// gen54.js — randomized, auto-graded exam-level generators for Math 54 (Lay + Nagle), units 54-1 … 54-14.
// Spec: GENERATOR_SPEC.md. Plain JS, no imports. Registers into globalThis.GEN.
(function(){
'use strict';
const G = (globalThis.GEN = globalThis.GEN || {});

// ---------------------------------------------------------------- core utils
const RETRY = { retry: true };
function need(c){ if(!c) throw RETRY; }
function mk(id, unit, ti, f, bal){ // bal (optional): {classes:[...], of:q=>class} — answer classes are drawn uniformly
  const type = TY[unit][ti];
  if(type === undefined) throw new Error('bad type index '+unit+' '+ti);
  return { id, type, make(r){
    const want = r.bool(); // True/False generators are balanced 50/50: retry until the truth value matches
    const target = bal ? r.pick(bal.classes) : null;
    for(let i=0;i<4000;i++){
      try { const q = f(r); if(q.kind==='tf' && q.answer!==want) continue; if(bal && bal.of(q)!==target) continue; return finishNum(q); }
      catch(e){ if(e !== RETRY) throw e; }
    }
    throw new Error('retry exhausted: '+id);
  }};
}
function finishNum(q){ // rounding requests get Q.tol (decimal places) and a numeric answer; exact answers say so
  if(q.kind!=='num' && q.kind!=='list') return q;
  const m = /(\d+|one|two|three|four) decimal place/i.exec(q.prompt||'');
  const toNum = x => (typeof x==='string' && /^-?\d+\/\d+$/.test(x)) ? (+x.split('/')[0])/(+x.split('/')[1]) : x;
  if(m){ const w = {one:1,two:2,three:3,four:4}[m[1].toLowerCase()] || +m[1]; q.tol = w; q.answer = Array.isArray(q.answer) ? q.answer.map(toNum) : toNum(q.answer); }
  else { const frac = x => typeof x==='string' && x.includes('/'); const any = Array.isArray(q.answer) ? q.answer.some(frac) : frac(q.answer);
    if(any && !/exact/i.test(q.prompt)) q.prompt += '<p>(Give the exact value; enter a non-integer as an exact fraction a/b.)</p>'; }
  return q;
}
function gcd(a,b){ a=Math.abs(a); b=Math.abs(b); while(b){ const t=a%b; a=b; b=t; } return a; }
class F {
  constructor(n, d){
    if(d === undefined) d = 1;
    if(!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error('bad fraction '+n+'/'+d);
    if(d < 0){ n = -n; d = -d; }
    const g = gcd(n, d) || 1; n /= g; d /= g;
    if(!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) throw RETRY; // overflow -> regenerate
    this.n = n === 0 ? 0 : n; this.d = d;
  }
  static of(x){ return x instanceof F ? x : new F(x, 1); }
  add(o){ o=F.of(o); return new F(this.n*o.d + o.n*this.d, this.d*o.d); }
  sub(o){ o=F.of(o); return new F(this.n*o.d - o.n*this.d, this.d*o.d); }
  mul(o){ o=F.of(o); return new F(this.n*o.n, this.d*o.d); }
  div(o){ o=F.of(o); if(o.n===0) throw new Error('div by 0'); return new F(this.n*o.d, this.d*o.n); }
  neg(){ return new F(-this.n, this.d); }
  eq(o){ o=F.of(o); return this.n===o.n && this.d===o.d; }
  isZero(){ return this.n === 0; }
  isInt(){ return this.d === 1; }
  sign(){ return Math.sign(this.n); }
  abs(){ return new F(Math.abs(this.n), this.d); }
  toNum(){ return this.n/this.d; }
  toString(){ return this.d===1 ? String(this.n) : this.n+'/'+this.d; }
}
const F0 = new F(0), F1 = new F(1);
const fr = (n,d) => new F(n, d===undefined?1:d);

// formatting
const SUP = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
const SUB = {'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};
const sup = n => String(n).split('').map(c=>SUP[c]).join('');
const sub = n => String(n).split('').map(c=>SUB[c]).join('');
function fs(x){ x = F.of(x); const s = x.d===1 ? String(Math.abs(x.n)) : Math.abs(x.n)+'/'+x.d; return (x.n<0?'−':'')+s; }
function fsp(x){ x=F.of(x); return (x.d!==1 || x.n<0) ? '('+fs(x)+')' : fs(x); }
function ans(x){ if(typeof x === 'number') return x; x = F.of(x); return x.d===1 ? x.n : x.n+'/'+x.d; }
const ansL = v => v.map(ans);
function mat(A, augAt){
  return '<table class="mat">'+A.map(r=>'<tr>'+r.map((x,j)=>'<td'+(augAt!==undefined && j===augAt?' style="border-left:1px solid currentColor;padding-left:6px"':'')+'>'+(typeof x==='string'?x:fs(x))+'</td>').join('')+'</tr>').join('')+'</table>';
}
const aug = (A,b) => mat(A.map((r,i)=>r.concat([b[i]])), A[0].length);
const col = v => mat(v.map(x=>[x]));
const tup = v => '('+v.map(fs).join(', ')+')';
// linear combination  c1*n1 + c2*n2 ...  (coefs numbers/F, names strings)
function lin(coefs, names, constFirst){
  let s = '';
  coefs.forEach((c,i)=>{
    c = F.of(c); if(c.isZero()) return;
    const nm = names[i]; const a = c.abs();
    const body = nm==='' ? fs(a) : (a.eq(1) ? nm : (a.d!==1 ? '('+fs(a)+')'+nm : fs(a)+nm));
    if(s===''){ s = (c.sign()<0?'−':'')+body; }
    else s += (c.sign()<0?' − ':' + ')+body;
  });
  return s===''?'0':s;
}
// polynomial in t from coefficient array [c0,c1,c2,...]
function poly(c, v){ v = v||'t'; const names = c.map((_,i)=> i===0?'':(i===1?v:v+sup(i))); return lin(c, names); }
const xs = n => Array.from({length:n},(_,i)=>'x'+sub(i+1));
function cxS(a,b){ a=F.of(a); b=F.of(b); if(b.isZero()) return fs(a); const bs=(b.abs().eq(1)?'':fs(b.abs()))+'i'; if(a.isZero()) return (b.sign()<0?'−':'')+bs; return fs(a)+(b.sign()<0?' − ':' + ')+bs; }
const dn = x => String(x).replace('-','−');
function r6(x){ return Math.round(x*1e6)/1e6; }
function f3(x){ return (Math.round(x*1000)/1000).toFixed(3).replace('-','−'); }
function fnum(x){ return Number.isInteger(x)? fs(x) : f3(x); }

// ---------------------------------------------------------------- random helpers
function rnz(r,a,b){ let x; do { x = r.int(a,b); } while(x===0); return x; }
function rvec(r,n,a,b){ return Array.from({length:n},()=>r.int(a,b)); }
function rpick(r, arr){ return arr[r.int(0, arr.length-1)]; }
function shuffled(r, arr){ return r.shuffle(arr.slice()); }
function mc(r, correct, distractors, fillers){
  const all = [correct];
  for(const d of distractors.concat(fillers||[])) if(all.length<5 && !all.includes(d)) all.push(d);
  need(all.length >= 4);
  const ch = r.shuffle(all.slice());
  return { choices: ch, answer: ch.indexOf(correct) };
}

// ---------------------------------------------------------------- integer / rational linear algebra
const eyeI = n => Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0));
const toF = A => A.map(r=>r.map(x=>F.of(x)));
const zerosF = (m,n) => Array.from({length:m},()=>Array.from({length:n},()=>F0));
function imul(A,B){ return A.map(r=>B[0].map((_,j)=>r.reduce((s,a,k)=>s+a*B[k][j],0))); }
function imv(A,v){ return A.map(r=>r.reduce((s,a,k)=>s+a*v[k],0)); }
function fmul(A,B){ return A.map(r=>B[0].map((_,j)=>r.reduce((s,a,k)=>s.add(F.of(a).mul(B[k][j])),F0))); }
function fmv(A,v){ return A.map(r=>r.reduce((s,a,k)=>s.add(F.of(a).mul(v[k])),F0)); }
const T_ = A => A[0].map((_,j)=>A.map(r=>r[j]));
function solveWork(M, rhs, x, nm){ // show how a small square system M x = rhs was solved
  nm = nm||'x';
  if(M.length===2){ const [[a,b],[c,d]] = M.map(r=>r.map(F.of)); const D = a.mul(d).sub(b.mul(c));
    return `det = (${fs(a)})(${fs(d)}) − (${fs(b)})(${fs(c)}) = ${fs(D)}, so ${nm} = (1/${fsp(D)})·${mat([[d,b.neg()],[c.neg(),a]])}${col(rhs)} = ${tup(x)}`; }
  return `row reduce ${aug(M,rhs)} ~ [I | ${nm}] with ${nm} = ${tup(x)}`;
}
const maxAbs = A => Math.max(...A.flat().map(x=>Math.abs(typeof x==='number'?x:F.of(x).toNum())));
const dotF = (u,v) => u.reduce((s,a,i)=>s.add(F.of(a).mul(v[i])),F0);
const doti = (u,v) => u.reduce((s,a,i)=>s+a*v[i],0);
function rref(A){
  const R = A.map(r=>r.map(x=>F.of(x)));
  const m = R.length, n = R[0].length, piv = [];
  let row = 0;
  for(let c=0;c<n && row<m;c++){
    let p=-1; for(let i=row;i<m;i++) if(!R[i][c].isZero()){ p=i; break; }
    if(p<0) continue;
    [R[row],R[p]] = [R[p],R[row]];
    const pv = R[row][c]; R[row] = R[row].map(x=>x.div(pv));
    for(let i=0;i<m;i++) if(i!==row && !R[i][c].isZero()){ const f=R[i][c]; R[i]=R[i].map((x,j)=>x.sub(f.mul(R[row][j]))); }
    piv.push(c); row++;
  }
  return { R, piv };
}
const rank = A => rref(A).piv.length;
function det(A){
  const n = A.length; const M = A.map(r=>r.map(x=>F.of(x))); let d = F1;
  for(let c=0;c<n;c++){
    let p=-1; for(let i=c;i<n;i++) if(!M[i][c].isZero()){ p=i; break; }
    if(p<0) return F0;
    if(p!==c){ [M[c],M[p]]=[M[p],M[c]]; d=d.neg(); }
    d = d.mul(M[c][c]);
    for(let i=c+1;i<n;i++){ const f=M[i][c].div(M[c][c]); if(!f.isZero()) M[i]=M[i].map((x,j)=>x.sub(f.mul(M[c][j]))); }
  }
  return d;
}
function inv(A){
  const n = A.length;
  const Au = A.map((r,i)=>r.map(x=>F.of(x)).concat(Array.from({length:n},(_,j)=>i===j?F1:F0)));
  const {R, piv} = rref(Au);
  if(piv.length<n || piv[n-1]!==n-1) throw new Error('singular');
  return R.map(r=>r.slice(n));
}
function nullBasis(A){
  const {R, piv} = rref(A); const n = A[0].length;
  const free = []; for(let j=0;j<n;j++) if(!piv.includes(j)) free.push(j);
  const vecs = free.map(f=>{ const v = Array(n).fill(F0); v[f]=F1; piv.forEach((pc,i)=>{ v[pc]=R[i][f].neg(); }); return v; });
  return { free, vecs, R, piv };
}
function randUnimod(r, n, maxE, steps){
  maxE = maxE||5;
  for(let tries=0;tries<1000;tries++){
    const A = eyeI(n); const k = steps || (n*2+1);
    for(let s=0;s<k;s++){
      const i = r.int(0,n-1); let j = r.int(0,n-2); if(j>=i) j++;
      const c = rnz(r,-2,2); for(let t=0;t<n;t++) A[i][t] += c*A[j][t];
    }
    let B = r.shuffle(A.map(x=>x.slice()));
    if(r.bool()){ const i=r.int(0,n-1); B[i]=B[i].map(x=>-x); }
    const z = B.flat().filter(x=>x===0).length;
    if(maxAbs(B)<=maxE && z <= Math.floor(n*n/3) ) return B;
  }
  throw RETRY;
}
// random m×n integer matrix with given rank and pivot columns piv (sorted). Returns {A, R(rref ints), piv}
function randRank(r, m, n, rk, maxE, piv){
  maxE = maxE||9;
  piv = piv || [0].concat(r.sample(Array.from({length:n-1},(_,i)=>i+1), rk-1)).sort((a,b)=>a-b);
  const R = Array.from({length:m},()=>Array(n).fill(0));
  for(let i=0;i<rk;i++){ R[i][piv[i]]=1; for(let j=piv[i]+1;j<n;j++) if(!piv.includes(j)) R[i][j]=r.int(-3,3); }
  const E = randUnimod(r, m, 4);
  const A = imul(E, R);
  need(maxAbs(A)<=maxE);
  for(let j=0;j<n;j++) need(A.some(row=>row[j]!==0));
  return { A, R, piv, E };
}
function pythQuads(){ // primitive-ish integer vectors in R^3 with integer norm
  return [[1,2,2,3],[2,3,6,7],[1,4,8,9],[4,4,7,9],[2,6,9,11],[6,6,7,11],[2,10,11,15],[3,4,12,13],[2,5,14,15]];
}
function signPerm3(r, v){ const p = r.shuffle([0,1,2]); return p.map(i=>v[i]*(r.bool()?1:-1)); }
function cross(a,b){ return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
// random orthogonal integer basis of R^3 with small entries: a, b ⟂ a, c = a×b / g
function orthoBasis3(r, maxE){
  maxE = maxE || 6;
  for(let t=0;t<500;t++){
    const a = rvec(r,3,-2,2); if(a.every(x=>x===0)) continue;
    const b = rvec(r,3,-3,3); if(b.every(x=>x===0) || doti(a,b)!==0) continue;
    let c = cross(a,b); const g = gcd(gcd(c[0],c[1]),c[2]); c = c.map(x=>x/g);
    const B=[a,b,c]; if(maxAbs(B)>maxE) continue;
    if(B.flat().filter(x=>x===0).length>3) continue;
    return B;
  }
  throw RETRY;
}
const TY = {
"54-1": [
"Row reduce to echelon/RREF; name pivot positions & free variables",
"Decide consistency and number of solutions from the augmented echelon form",
"Parameter problems: for which h, k is the system inconsistent / unique / infinite",
"Write solution sets in parametric vector form (nonhomogeneous = particular + Nul A)",
"Is b in Span{v₁,…,vₖ}? Do the columns span ℝᵐ (pivot in every row)?",
"True/False on existence & uniqueness with a one-line reason or counterexample"
],
"54-2": [
"Test linear independence (pivot in every column) and find a dependence relation",
"Parameter for which a set is dependent",
"Standard matrix of T from T(eᵢ) or from geometry (rotation, reflection, shear, projection)",
"Decide one-to-one / onto for T(x)=Ax and justify with pivots",
"True/False: sets containing 0, more vectors than entries, subsets/supersets of dependent sets"
],
"54-3": [
"Matrix algebra rules: (AB)ᵀ, (AB)⁻¹, non-commutativity, AB=AC ⇏ B=C",
"Inverse by row reducing [A I]; 2×2 formula",
"Solve matrix equations for X (e.g. AXB = C)",
"Elementary matrices: what they do and their inverses",
"Invertible Matrix Theorem chains: given one fact, list everything that follows",
"True/False with counterexamples"
],
"54-4": [
"Cofactor expansion along the best row/column",
"Determinant via row reduction, tracking swaps and scalings",
"det(AB), det(Aᵀ), det(A⁻¹), det(cA)=cⁿdet A",
"Parameter values making det 0 (non-invertible)",
"Area/volume of parallelograms/parallelepipeds and of their images under T (|det|·area)",
"Cramer's rule: one unknown xᵢ = det Aᵢ(b)/det A"
],
"54-5": [
"Is it a subspace? (zero vector, closed under + and scalar ·) in ℝⁿ, ℙₙ, matrices, functions",
"Basis for Nul A (parametric form) and Col A (pivot columns of the ORIGINAL A)",
"Is a map linear? Find its kernel and range (e.g. p ↦ (p(0), p(1)))",
"Is a vector in Nul A / Col A?",
"True/False on subspaces"
],
"54-6": [
"Is a set a basis? Spanning-set and basis theorems",
"Coordinate vectors [x]_B in ℝⁿ and ℙₙ; isomorphism with ℝⁿ",
"Dimension of Nul, Col, Row; rank theorem rank + dim Nul = n and its consequences",
"Change of basis P_{C←B} and converting coordinates",
"All True/False from Lay 4.5"
],
"54-7": [
"Verify an eigenvector / eigenvalue",
"Characteristic polynomial for 2×2, 3×3, triangular matrices",
"Eigenspace bases; algebraic vs geometric multiplicity",
"Diagonalize A = PDP⁻¹ or prove it is impossible",
"Compute Aᵏ via diagonalization",
"Similarity invariants; True/False"
],
"54-8": [
"Matrix of T relative to bases B and C; matrix of differentiation on ℙₙ",
"B-matrix of x ↦ Ax; connection to diagonalization",
"Complex eigenvalues and eigenvectors of a real 2×2",
"Write A = PCP⁻¹ with C = [a −b; b a]; find r = |λ| and the angle",
"Long-run behaviour of Aᵏx (spiral in / out / circle)"
],
"54-9": [
"Dot product, length, distance, unit vectors, angle",
"Orthogonal complement W⊥ (as a null space); Row A ⊥ Nul A; (Col A)⊥ = Nul Aᵀ",
"Check orthogonal / orthonormal sets; coordinates via dot products",
"Projection onto a line and onto a subspace (needs an ORTHOGONAL basis)",
"Distance from a point to a subspace; orthogonal decomposition y = ŷ + z",
"Matrices with orthonormal columns (UᵀU = I); True/False"
],
"54-10": [
"Gram–Schmidt in ℝⁿ and in ℙₙ with an integral inner product",
"QR factorization (R = QᵀA)",
"Least squares via AᵀAx̂ = Aᵀb and via QR (Rx̂ = Qᵀb); least-squares error",
"Line/curve of best fit set-up",
"When the least-squares solution is unique",
"Check inner-product axioms; norms/projections in C[a,b]"
],
"54-11": [
"Orthogonally diagonalize a symmetric matrix (incl. repeated eigenvalue → Gram–Schmidt inside the eigenspace)",
"Spectral decomposition A = Σ λᵢuᵢuᵢᵀ",
"Why symmetric ⇒ real eigenvalues and orthogonal eigenvectors",
"SVD by hand for 2×2, 3×2, 2×3; singular values from AᵀA",
"Bases for Col A, Nul A, Row A, Nul Aᵀ and the rank from an SVD; True/False"
],
"54-12": [
"General solution for distinct real, repeated, and complex roots",
"Initial value problems",
"Find the ODE given its solutions",
"Undetermined coefficients: trial forms incl. products like t·eᵗcos t, and the ×tˢ resonance rule",
"‘Write the form only, do not solve’ questions",
"Superposition for sums of forcing terms; Wronskian/independence; damping regimes",
"Reduction of order: find y₂ = v·y₁"
],
"54-13": [
"Convert a higher-order ODE or a coupled system to x′ = Ax",
"Verify solutions; Wronskian of vector functions; fundamental matrix",
"Solve x′ = Ax with distinct real eigenvalues + IVP",
"Repeated eigenvalue with a full eigenspace",
"Complex eigenvalues → two real solutions (real & imaginary parts)",
"Long-term behaviour (→0, saddle, spiral) and which initial vectors decay; True/False"
],
"54-14": [
"Fourier series of a piecewise function on [−L, L]",
"Use even/odd symmetry to skip integrals",
"Value the series converges to at jumps and endpoints (average)",
"Cosine and sine series on [0, L] (even/odd extensions)",
"Evaluate a numerical series by plugging a point into a Fourier series",
"Orthogonality integrals"
]
};

// ================================================================ 54-1  Lay 1.1–1.5
G['54-1'] = [
mk('54-1-pivot-cols','54-1',0,r=>{
  const m = r.int(3,4), n = r.int(m===3?4:4,5), rk = r.int(2,Math.min(m,n)-1+ (m===3?1:0));
  const {A, piv} = randRank(r,m,n,rk,9);
  const {R} = rref(A);
  const free = []; for(let j=0;j<n;j++) if(!piv.includes(j)) free.push(j);
  return { prompt:`<p>Row reduce the matrix</p>${mat(A)}<p>Which columns of A are <b>pivot columns</b>? Enter the column numbers (1–${n}), comma-separated.</p>`,
    kind:'list', unordered:true, answer: piv.map(p=>p+1),
    hint:'Reduce to echelon form; a pivot column is one containing a leading entry. Pivot positions are read off the echelon form but refer to columns of A.',
    solution:`<p>RREF(A) = </p>${mat(R)}<p>Leading 1s sit in columns ${piv.map(p=>p+1).join(', ')}, so those are the pivot columns (${rk} pivots). For the system Ax = 0 the free variables are ${free.map(f=>'x'+sub(f+1)).join(', ')} (${n-rk} of them).</p>`,
    _d:{A} };
}),
mk('54-1-rref-row','54-1',0,r=>{
  const n = 5, rk = 3; const {A, piv} = randRank(r,3,n,rk,9,[0,1,3].map(x=>x));
  const {R} = rref(A); const k = r.int(1,3);
  return { prompt:`<p>Find the reduced row echelon form of</p>${mat(A)}<p>Enter <b>row ${k}</b> of RREF(A) (5 entries).</p>`,
    kind:'list', answer: ansL(R[k-1]),
    hint:'Forward-eliminate to echelon form, then clear above each pivot and scale pivots to 1.',
    solution:`<p>Row reducing gives RREF(A) = </p>${mat(R)}<p>Pivot columns: ${piv.map(p=>p+1).join(', ')}; x${sub(3)} and x${sub(5)} are free. Row ${k} is ${tup(R[k-1])}.</p>`,
    _d:{A,k} };
}),
mk('54-1-consistency','54-1',1,r=>{
  const outcome = r.pick(['none','unique','inf','inf']);
  let m, n, piv;
  if(outcome==='unique'){ n = r.int(2,3); m = n + r.int(0,1); piv = Array.from({length:n},(_,i)=>i); }
  else if(outcome==='none'){ n = r.int(3,4); m = r.int(3,4); const rk = r.int(1,Math.min(m,n+1)-1);
    piv = r.sample(Array.from({length:n},(_,i)=>i), rk).sort((a,b)=>a-b).concat([n]); need(piv[0]===0); }
  else { n = r.int(3,4); m = r.int(3,4); const rk = r.int(1,Math.min(m,n-1)); piv = [0].concat(r.sample(Array.from({length:n-1},(_,i)=>i+1), rk-1)).sort((a,b)=>a-b); }
  need(piv.length <= m);
  const {A:Ab} = randRank(r,m,n+1,piv.length,9,piv);
  const A = Ab.map(x=>x.slice(0,n)), b = Ab.map(x=>x[n]);
  const {R} = rref(Ab); const rkA = piv.filter(p=>p<n).length;
  const L = { none:'No solution (inconsistent)', unique:'Exactly one solution', inf1:'Infinitely many solutions, with 1 free variable', inf2:'Infinitely many solutions, with 2 free variables', inf3:'Infinitely many solutions, with 3 free variables'};
  const correct = outcome==='none'?L.none : outcome==='unique'?L.unique : L['inf'+(n-rkA)];
  const o = mc(r, correct, [L.none,L.unique,L.inf1,L.inf2], [L.inf3]);
  const why = outcome==='none' ? `the augmented column is a pivot column (a row [0 … 0 | nonzero]), so the system is inconsistent`
    : outcome==='unique' ? `it is consistent and every one of the ${n} variable columns has a pivot, so there are no free variables`
    : `it is consistent (no pivot in the last column) and ${n}−${rkA} = ${n-rkA} variable column(s) lack a pivot`;
  return { prompt:`<p>The augmented matrix of a linear system in ${n} unknowns is</p>${aug(A,b)}<p>How many solutions does the system have?</p>`,
    kind:'mc', ...o, hint:'Reduce to echelon form. Pivot in the augmented column ⇒ inconsistent; otherwise count variable columns without pivots.',
    solution:`<p>RREF of the augmented matrix:</p>${mat(R, n)}<p>Here ${why}. Answer: ${correct}.</p>`, _d:{A,b,outcome,correct} };
}),
...['h','k'].map(which=>mk('54-1-param-'+which,'54-1',2,r=>{
  const r1 = rvec(r,3,-4,4), r2 = rvec(r,3,-4,4); need(r1[0]*r2[1]-r1[1]*r2[0]!==0); need(r1[0]!==0);
  const b1 = r.int(-6,6), b2 = r.int(-6,6), al = rnz(r,-3,3), be = rnz(r,-3,3);
  const h0 = al*r1[2]+be*r2[2], k0 = al*b1+be*b2; need(h0!==0 && r1[2]!==0);
  const row3 = [al*r1[0]+be*r2[0], al*r1[1]+be*r2[1]];
  need(Math.abs(row3[0])<=12 && Math.abs(row3[1])<=12 && Math.abs(h0)<=20 && Math.abs(k0)<=30);
  const disp = [r1.concat([b1]), r2.concat([b2]), row3.concat(['h','k'])].map(x=>x.map(y=>typeof y==='string'?y:fs(y)));
  const M = '<table class="mat">'+disp.map(row=>'<tr>'+row.map((x,j)=>'<td'+(j===3?' style="border-left:1px solid currentColor;padding-left:6px"':'')+'>'+x+'</td>').join('')+'</tr>').join('')+'</table>';
  const sol = `<p>Row 3 is built from rows 1–2: R₃ − (${fs(al)})R₁ − (${fs(be)})R₂ turns row 3 into [0 0 h − ${fsp(h0)} | k − ${fsp(k0)}] (rows 1–2 already have pivots in columns 1–2 since ${fs(r1[0])}·${fsp(r2[1])} − ${fsp(r1[1])}·${fsp(r2[0])} ≠ 0).</p>
  <p>• h ≠ ${fs(h0)}: pivot in column 3 ⇒ unique solution for every k.<br>• h = ${fs(h0)}, k ≠ ${fs(k0)}: row [0 0 0 | nonzero] ⇒ inconsistent.<br>• h = ${fs(h0)}, k = ${fs(k0)}: x₃ free ⇒ infinitely many.</p>`;
  if(which==='h') return { prompt:`<p>Consider the system with augmented matrix</p>${M}<p>Find the value of h for which the system does <b>not</b> have a unique solution (for any k).</p>`,
    kind:'num', answer:h0, hint:'Eliminate below the first two pivots; the (3,3) entry becomes h minus a constant.', solution:sol, _d:{r1,r2,row3,b1,b2,which,h0} };
  return { prompt:`<p>Consider the system with augmented matrix</p>${M}<p>Suppose h is chosen so that the coefficient matrix is singular. For which value of k is the system then <b>consistent</b> (infinitely many solutions)?</p>`,
    kind:'num', answer:k0, hint:'After elimination, row 3 reads [0 0 h−h₀ | k−k₀]. With h = h₀ you need k − k₀ = 0.', solution:sol, _d:{r1,r2,row3,b1,b2,which,h0,k0} };
})),
...['p','u'].map(which=>mk('54-1-pvf-'+which,'54-1',3,r=>{
  const n = r.int(4,5), m = 3, rk = r.int(2, 3); need(n-rk>=1 && n-rk<=3);
  const {A, piv} = randRank(r,m,n,rk,8);
  const x0 = rvec(r,n,-3,3); const b = imv(A,x0); need(maxAbs([b])<=20);
  const Ab = A.map((row,i)=>row.concat([b[i]]));
  const {R} = rref(Ab);
  const free = []; for(let j=0;j<n;j++) if(!piv.includes(j)) free.push(j);
  const p = Array(n).fill(F0); piv.forEach((pc,i)=>{ p[pc]=R[i][n]; });
  const fj = r.pick(free);
  const u = Array(n).fill(F0); u[fj]=F1; piv.forEach((pc,i)=>{ u[pc]=R[i][fj].neg(); });
  const allU = free.map(f=>{ const w=Array(n).fill(F0); w[f]=F1; piv.forEach((pc,i)=>{ w[pc]=R[i][f].neg(); }); return w; });
  const form = 'x = p + '+free.map(f=>'x'+sub(f+1)+'·u'+sub(f+1)).join(' + ');
  const sol = `<p>RREF of [A | b]:</p>${mat(R,n)}<p>Basic variables x${piv.map(q=>sub(q+1)).join(', x')}; free variables ${free.map(f=>'x'+sub(f+1)).join(', ')}. Solving each row for its basic variable and writing x in terms of the free variables:</p><p>${form}, with p = ${tup(p)}${free.map((f,i)=>', u'+sub(f+1)+' = '+tup(allU[i])).join('')}.</p><p>p solves Ax = b (free variables = 0); the u's span Nul A.</p>`;
  const q = which==='p' ? `Enter the particular vector <b>p</b> (the solution with all free variables = 0).` : `Enter the vector <b>u${sub(fj+1)}</b> that multiplies the free variable x${sub(fj+1)}.`;
  return { prompt:`<p>Solve Ax = b where</p><p>A = ${mat(A)} &nbsp; b = ${col(b)}</p><p>Write the solution set in parametric vector form ${form}. ${q}</p>`,
    kind:'list', answer: ansL(which==='p'?p:u), hint:'Row reduce [A | b] to RREF, solve for basic variables, and split x into constant part + free-variable parts.',
    solution: sol, _d:{A,b,which,fj,free} };
})),
mk('54-1-span-param','54-1',4,r=>{
  const v1 = rvec(r,3,-4,4), v2 = rvec(r,3,-4,4); const nn = cross(v1,v2); need(nn[2]!==0 && nn[0]!==0);
  const a = rnz(r,-2,2), c = rnz(r,-2,2); const v3 = v1.map((x,i)=>a*x+c*v2[i]); need(maxAbs([v3])<=10);
  const b1 = r.int(-6,6), b2 = r.int(-6,6);
  const h0 = fr(-(nn[0]*b1+nn[1]*b2), nn[2]);
  const bs = [fs(b1),fs(b2),'h'];
  return { prompt:`<p>Let v₁ = ${tup(v1)}, v₂ = ${tup(v2)}, v₃ = ${tup(v3)} and b = (${bs.join(', ')}).</p><p>For what value of h is b in Span{v₁, v₂, v₃}?</p>`,
    kind:'num', answer: ans(h0), hint:'Row reduce [v₁ v₂ v₃ | b]. The span is only a plane (v₃ depends on v₁, v₂), so a zero row appears; set the augmented entry there to 0.',
    solution:`<p>Note v₃ = ${fs(a)}v₁ + ${fsp(c)}v₂, so the span is the plane through 0 spanned by v₁, v₂. Row reducing [v₁ v₂ v₃ | b] leaves a row [0 0 0 | expression in h], and consistency needs it to be 0. Equivalently b must be orthogonal to the normal n = v₁ × v₂ = ${tup(nn)}: ${fs(nn[0])}·${fsp(b1)} + ${fsp(nn[1])}·${fsp(b2)} + ${fsp(nn[2])}h = 0 ⇒ h = ${fs(h0)}.</p>`,
    _d:{V:[v1,v2,v3], b1, b2} };
}),
mk('54-1-span-cols','54-1',4,r=>{
  const m = r.int(3,4), n = r.int(3,5); const full = r.bool();
  const rk = full ? m : r.int(2, m-1); need(rk<=n);
  const {A} = randRank(r,m,n,rk,9);
  const {R} = rref(A);
  return { prompt:`<p>Let A = </p>${mat(A)}<p>True or false: the columns of A span ℝ${sup(m)} (equivalently, Ax = b is consistent for every b in ℝ${sup(m)}).</p>`,
    kind:'tf', answer: rk===m, hint:'Columns span ℝᵐ ⇔ A has a pivot in every ROW. Having more columns than rows is not enough.',
    solution:`<p>RREF(A) = </p>${mat(R)}<p>There are ${rk} pivots and ${m} rows, so ${rk===m?'every row has a pivot: the columns span ℝ'+sup(m)+'. TRUE.':'some row has no pivot (a zero row), so some b give [0 … 0 | nonzero]: the columns do NOT span ℝ'+sup(m)+'. FALSE.'+(n>m?' (Trap: '+n+' columns in ℝ'+sup(m)+' still need not span.)':'')}</p>`,
    _d:{A, m} };
}),
mk('54-1-tf-exist','54-1',5,r=>{
  const m = r.int(2,5), n = r.int(2,5), p = r.int(1,Math.min(m,n)); const k = r.int(0,3);
  const st = r.pick(['all_b','atmost1','nontriv','span','free','unique']);
  const S = { all_b:`Ax = b has a solution for every b in ℝ${sup(m)}.`, atmost1:`For every b, Ax = b has at most one solution.`,
    nontriv:`Ax = 0 has a nontrivial solution.`, span:`The columns of A span ℝ${sup(m)}.`, free:`Whenever Ax = b is consistent, its general solution has exactly ${k} free variable${k===1?'':'s'}.`,
    unique:`Ax = b has exactly one solution for every b in ℝ${sup(m)}.` };
  const truth = { all_b:p===m, atmost1:p===n, nontriv:p<n, span:p===m, free:k===n-p, unique:p===m&&p===n }[st];
  const reason = { all_b:`consistent for all b ⇔ pivot in every row ⇔ p = m; here p = ${p}, m = ${m}.`, atmost1:`at most one solution ⇔ no free variables ⇔ pivot in every column ⇔ p = n; here p = ${p}, n = ${n}.`,
    nontriv:`nontrivial solution ⇔ a free variable ⇔ p &lt; n; here p = ${p}, n = ${n}.`, span:`span ℝᵐ ⇔ pivot in every row ⇔ p = m; here p = ${p}, m = ${m}.`,
    free:`#free variables = n − p = ${n} − ${p} = ${n-p} (for any consistent b).`, unique:`unique solution for all b needs a pivot in every row AND every column (p = m = n); here m = ${m}, n = ${n}, p = ${p}.` }[st];
  return { prompt:`<p>A is a ${m}×${n} matrix whose echelon form has exactly ${p} pivot position${p===1?'':'s'}.</p><p>True or false: ${S[st]}</p>`,
    kind:'tf', answer: truth, hint:'Pivot in every row ⇔ existence for all b. Pivot in every column ⇔ uniqueness. #free = n − #pivots.',
    solution:`<p>${truth?'TRUE':'FALSE'}: ${reason}</p>`, _d:{m,n,p,k,st} };
}),
];

// ================================================================ 54-2  Lay 1.7–1.9
function minorOf(A,i,j){ return A.filter((_,a)=>a!==i).map(row=>row.filter((_,b)=>b!==j)); }
function det2Work(B){ const [[a,b],[c,d]] = B.map(r=>r.map(F.of)); return `(${fs(a)})(${fs(d)}) − (${fs(b)})(${fs(c)}) = ${fs(det(B))}`; }
function det3Work(B){ const [[a,b,c],[d,e,f],[g,h,k]] = B.map(r=>r.map(F.of));
  return `${fsp(a)}[(${fs(e)})(${fs(k)}) − (${fs(f)})(${fs(h)})] − ${fsp(b)}[(${fs(d)})(${fs(k)}) − (${fs(f)})(${fs(g)})] + ${fsp(c)}[(${fs(d)})(${fs(h)}) − (${fs(e)})(${fs(g)})] = ${fs(det(B))}`; }
function detNWork(B){ return B.length===2?det2Work(B):B.length===3?det3Work(B):'det = '+fs(det(B)); }
function rowExpandWork(A,i){ // cofactor expansion of det A along row i, with each minor evaluated
  const terms = A[i].map((a,b)=>{ if(F.of(a).isZero()) return null; const Mn = minorOf(A,i,b); const sg = (i+b)%2?'−':'+'; return { txt:`${fs(a)}·(${sg}M${sub(i+1)}${sub(b+1)}) with M${sub(i+1)}${sub(b+1)} = ${detNWork(Mn)}`, val: F.of(a).mul(det(Mn)).mul((i+b)%2?-1:1) }; }).filter(Boolean);
  return { txt: terms.map(t=>t.txt).join('; '), sum: terms.map(t=>fsp(t.val)).join(' + ')||'0' };
}
function linHWork(M,i,j,D,C){
  const Mn = minorOf(M,i,j); const sg = (i+j)%2 ? '−' : '+';
  const M0 = M.map(x=>x.slice()); M0[i][j] = 0; const R0 = rowExpandWork(M0,i);
  return `Expand along row ${i+1}. The h-term is h·C${sub(i+1)}${sub(j+1)} with C${sub(i+1)}${sub(j+1)} = ${sg}det${mat(Mn)} = ${sg}(${detNWork(Mn)}) = ${fs(C)}. The other entries of row ${i+1} give ${R0.txt}; their total (= det with h = 0) is ${R0.sum} = ${fs(D)}. So det = ${fs(C)}h ${D.sign()<0?'−':'+'} ${fs(D.abs())}`;
}
function detLinearH(r, n, maxE){ // n×n integer matrix with one entry 'h'; returns {M, pos, h0(F)} with det linear in h, coefficient ≠ 0
  const M = Array.from({length:n},()=>rvec(r,n,-4,4));
  const i = r.int(0,n-1), j = r.int(0,n-1);
  const M0 = M.map(x=>x.slice()); M0[i][j]=0; const M1 = M.map(x=>x.slice()); M1[i][j]=1;
  const D = det(M0), C = det(M1).sub(D); need(!C.isZero()); const h0 = D.neg().div(C);
  need(Math.abs(h0.toNum())<=30 && h0.d<=6);
  const disp = M.map((row,a)=>row.map((x,b)=>(a===i&&b===j)?'h':fs(x)));
  return { M, i, j, h0, D, C, disp };
}
G['54-2'] = [
mk('54-2-dep-relation','54-2',0,r=>{
  const {A} = randRank(r,4,3,3,6); const V = T_(A); const c = [rnz(r,-3,3),rnz(r,-3,3),r.int(-3,3)];
  const v4 = V[0].map((_,i)=>c[0]*V[0][i]+c[1]*V[1][i]+c[2]*V[2][i]); need(maxAbs([v4])<=20);
  const all = T_([...V, v4]); const {R} = rref(all);
  return { prompt:`<p>The vectors v₁ = ${tup(V[0])}, v₂ = ${tup(V[1])}, v₃ = ${tup(V[2])}, v₄ = ${tup(v4)} in ℝ⁴ are linearly dependent. Find the weights with v₄ = c₁v₁ + c₂v₂ + c₃v₃. Enter c₁, c₂, c₃.</p>`,
    kind:'list', answer:c, hint:'Row reduce [v₁ v₂ v₃ v₄]; the last column of the RREF holds the weights.',
    solution:`<p>RREF[v₁ v₂ v₃ v₄] = </p>${mat(R)}<p>x₄ is free; setting x₄ = −1 gives the dependence relation ${fs(c[0])}v₁ + ${fsp(c[1])}v₂ + ${fsp(c[2])}v₃ − v₄ = 0, i.e. (c₁,c₂,c₃) = ${tup(c)}.</p>`, _d:{V, v4} };
}),
mk('54-2-indep-tf','54-2',0,r=>{
  const n = r.int(3,4), k = r.int(3,n); const ind = r.bool(); const rk = ind?k:k-1;
  let V; if(ind){ V = T_(randRank(r,n,k,k,7).A); } else { const W = T_(randRank(r,n,k-1,k-1,6).A); const a=rnz(r,-2,2), b=rnz(r,-2,2); const [i,j]=r.sample(Array.from({length:k-1},(_,t)=>t),2); W.push(W[i].map((x,t)=>a*x+b*W[j][t])); V = r.shuffle(W); }
  for(const v of V) need(v.some(x=>x!==0)); need(maxAbs(V)<=12); const A = T_(V);
  for(let a=0;a<k;a++) for(let b=a+1;b<k;b++){ need(rank([V[a],V[b]])===2); } // no obvious multiples
  const {R} = rref(A);
  return { prompt:`<p>True or false: the set {${V.map(tup).join(', ')}} in ℝ${sup(n)} is linearly independent.</p>`,
    kind:'tf', answer: ind, hint:'Put the vectors as columns and row reduce: independent ⇔ pivot in every column.',
    solution:`<p>RREF of [v₁ … v${sub(k)}] = </p>${mat(R)}<p>${ind?'Every column has a pivot ⇒ only the trivial solution ⇒ INDEPENDENT (TRUE).':'A column lacks a pivot ⇒ free variable ⇒ nontrivial dependence relation ⇒ DEPENDENT (FALSE), even though no vector is a multiple of another.'}</p>`, _d:{V} };
}),
...[3,4].map(n=>mk('54-2-param-dep'+n,'54-2',1,r=>{
  const {M,i,j,h0,D,C,disp} = detLinearH(r,n);
  const cols = T_(disp);
  return { prompt:`<p>For what value of h are the columns of the matrix</p>${mat(disp)}<p>linearly <b>dependent</b>?</p>`,
    kind:'num', answer: ans(h0), hint:'n vectors in ℝⁿ are dependent ⇔ some column lacks a pivot. Row reduce keeping h, pivoting on the h-free rows first.',
    solution:`<p>n vectors in ℝⁿ are dependent ⇔ [v₁ ⋯ vₙ] has a column without a pivot. Row reduce, using the rows other than row ${i+1} as pivot rows: with row ${i+1} and column ${j+1} deleted, the h-free part has a pivot in every row, so these rows clear row ${i+1} in every column except column ${j+1}, with no division by an expression in h. Row ${i+1} is left with the single entry h − ${fsp(h0)} in column ${j+1}. So column ${j+1} lacks a pivot (dependent) ⇔ h − ${fsp(h0)} = 0 ⇔ h = ${fs(h0)}.</p>`, _d:{M,i,j} };
})),
mk('54-2-std-geom','54-2',2,r=>{
  const k = rnz(r,-3,3);
  const OPS = [
    {d:'rotation by 90° counterclockwise', m:[[0,-1],[1,0]], t:{rot:90}},
    {d:'rotation by 90° clockwise', m:[[0,1],[-1,0]], t:{rot:-90}},
    {d:'rotation by 180°', m:[[-1,0],[0,-1]], t:{rot:180}},
    {d:'reflection across the x₁-axis', m:[[1,0],[0,-1]], t:{refl:0}},
    {d:'reflection across the x₂-axis', m:[[-1,0],[0,1]], t:{refl:90}},
    {d:'reflection across the line x₂ = x₁', m:[[0,1],[1,0]], t:{refl:45}},
    {d:'reflection across the line x₂ = −x₁', m:[[0,-1],[-1,0]], t:{refl:-45}},
    {d:`horizontal shear sending e₂ to e₂ + ${fsp(k)}e₁`, m:[[1,k],[0,1]], t:{hs:k}},
    {d:`vertical shear sending e₁ to e₁ + ${fsp(k)}e₂`, m:[[1,0],[k,1]], t:{vs:k}},
    {d:'projection onto the x₁-axis', m:[[1,0],[0,0]], t:{proj:0}},
  ];
  const [o1,o2] = r.sample(OPS,2);
  const Mx = imul(o2.m, o1.m); need(!(Mx[0][0]===Mx[1][1] && Mx[0][1]===0 && Mx[1][0]===0 && Mx[0][0]===1));
  const commute = JSON.stringify(imul(o1.m, o2.m))===JSON.stringify(Mx);
  return { prompt:`<p>T: ℝ² → ℝ² first performs a <b>${o1.d}</b> and then a <b>${o2.d}</b>. Find the standard matrix of T. Enter its entries row by row (a₁₁, a₁₂, a₂₁, a₂₂).</p>`,
    kind:'list', answer: Mx.flat(), hint:'Standard matrix = [T(e₁) T(e₂)]. Push e₁ and e₂ through the FIRST step, then the second.',
    solution:`<p>Matrix of step 1: ${mat(o1.m)}, step 2: ${mat(o2.m)}. Step 1 sends e₁ to its first column ${tup([o1.m[0][0],o1.m[1][0]])} and e₂ to ${tup([o1.m[0][1],o1.m[1][1]])}; step 2 then sends these to ${tup([Mx[0][0],Mx[1][0]])} and ${tup([Mx[0][1],Mx[1][1]])}. So the standard matrix is [T(e₁) T(e₂)] = ${mat(Mx)} (${commute?'here the two steps happen to commute, so the other order gives the same matrix; in general the order matters':'doing the steps in the other order gives a different matrix'}). Check: T(e₁) = ${tup([Mx[0][0],Mx[1][0]])}, T(e₂) = ${tup([Mx[0][1],Mx[1][1]])}.</p>`, _d:{t1:o1.t, t2:o2.t} };
}),
mk('54-2-std-images','54-2',2,r=>{
  const U = randUnimod(r,2,4); const u = [U[0][0],U[1][0]], v = [U[0][1],U[1][1]];
  need(!(Math.abs(u[0])+Math.abs(u[1])===1 && Math.abs(v[0])+Math.abs(v[1])===1));
  const m = r.int(2,3); const A = Array.from({length:m},()=>rvec(r,2,-4,4)); need(rank(A)>=1);
  const p = imv(A,u), q = imv(A,v);
  return { prompt:`<p>A linear transformation T: ℝ² → ℝ${sup(m)} satisfies T${tup(u)} = ${tup(p)} and T${tup(v)} = ${tup(q)}. Find the standard matrix A of T. Enter its entries row by row.</p>`,
    kind:'list', answer: A.flat(), hint:'Write e₁ and e₂ as combinations of u and v (row reduce [u v | e₁ e₂]) and use linearity: A = [T(e₁) T(e₂)].',
    solution:`<p>Row reduce [u v | e₁ e₂] = ${mat(U.map((row,a)=>row.concat(a===0?[1,0]:[0,1])),2)} ~ [I | W] with W = ${mat(inv(U))}. Column 1 of W gives e₁ = (${fs(inv(U)[0][0])})u + (${fs(inv(U)[1][0])})v and column 2 gives e₂ = (${fs(inv(U)[0][1])})u + (${fs(inv(U)[1][1])})v. By linearity T(e₁) = (${fs(inv(U)[0][0])})T(u) + (${fs(inv(U)[1][0])})T(v) = ${tup(A.map(row=>row[0]))} and T(e₂) = (${fs(inv(U)[0][1])})T(u) + (${fs(inv(U)[1][1])})T(v) = ${tup(A.map(row=>row[1]))}. So A = [T(e₁) T(e₂)] = ${mat(A)}.</p>`, _d:{u,v,p,q} };
}),
mk('54-2-onto-11','54-2',3,r=>{
  const m = r.int(2,4), n = r.int(2,4); const rk = r.int(Math.max(1,Math.min(m,n)-1), Math.min(m,n));
  const {A} = randRank(r,m,n,rk,8); const {R} = rref(A);
  const one = rk===n, onto = rk===m;
  const L = ['One-to-one and onto','One-to-one but not onto','Onto but not one-to-one','Neither one-to-one nor onto'];
  const correct = L[one&&onto?0:one?1:onto?2:3];
  const o = mc(r, correct, L.filter(x=>x!==correct));
  return { prompt:`<p>Let T(x) = Ax with A = </p>${mat(A)}<p>so T: ℝ${sup(n)} → ℝ${sup(m)}. Which describes T?</p>`, kind:'mc', ...o,
    hint:'One-to-one ⇔ pivot in every column; onto ⇔ pivot in every row.',
    solution:`<p>RREF(A) = ${mat(R)} has ${rk} pivots. Columns: ${n} ⇒ ${one?'every column has a pivot ⇒ one-to-one':'a free variable ⇒ not one-to-one'}. Rows: ${m} ⇒ ${onto?'pivot in every row ⇒ onto':'a zero row ⇒ not onto'}.</p>`, _d:{A, correct} };
}, {classes:['One-to-one and onto','One-to-one but not onto','Onto but not one-to-one','Neither one-to-one nor onto'], of:q=>q._d.correct}),
mk('54-2-formula-11','54-2',3,r=>{
  const m = r.int(2,4), n = r.int(2,4); const rk = r.int(Math.max(1,Math.min(m,n)-1), Math.min(m,n));
  const {A} = randRank(r,m,n,rk,6); const {R} = rref(A);
  const one = rk===n, onto = rk===m;
  const L = ['One-to-one and onto','One-to-one but not onto','Onto but not one-to-one','Neither one-to-one nor onto'];
  const correct = L[one&&onto?0:one?1:onto?2:3];
  const o = mc(r, correct, L.filter(x=>x!==correct));
  const comps = A.map(row=>lin(row, xs(n)));
  return { prompt:`<p>Define T: ℝ${sup(n)} → ℝ${sup(m)} by T(${xs(n).join(', ')}) = (${comps.join(', ')}).</p><p>Which describes T?</p>`, kind:'mc', ...o,
    hint:'Write the standard matrix (coefficients row by row), then count pivots.',
    solution:`<p>Standard matrix A = ${mat(A)}, RREF ${mat(R)}: ${rk} pivots for ${n} columns and ${m} rows. ${one?'Pivot in every column ⇒ one-to-one.':'Free variable ⇒ T(x)=0 has nontrivial solutions ⇒ not one-to-one.'} ${onto?'Pivot in every row ⇒ onto.':'Zero row ⇒ not onto.'}</p>`, _d:{A, correct} };
}, {classes:['One-to-one and onto','One-to-one but not onto','Onto but not one-to-one','Neither one-to-one nor onto'], of:q=>q._d.correct}),
mk('54-2-tf-sets','54-2',4,r=>{
  const kind = r.pick(['zero','toomany','multiple','indep','depcombo','subset','superset']);
  let V, n, claimDep = r.bool(), note='';
  if(kind==='zero'){ n=r.int(3,4); const k=r.int(2,3); V = Array.from({length:k},()=>rvec(r,n,-5,5)); V.splice(r.int(0,k),0,Array(n).fill(0)); note='The set contains the zero vector, which always makes it dependent (1·0 = 0 is a nontrivial relation).'; }
  else if(kind==='toomany'){ n=r.int(2,3); const k=n+1; V = Array.from({length:k},()=>rvec(r,n,-5,5)); note=`${k} vectors in ℝ${sup(n)}: more vectors than entries ⇒ dependent (Theorem 8), no computation needed.`; }
  else if(kind==='multiple'){ n=r.int(3,4); const a=rvec(r,n,-4,4); const c=rnz(r,-3,3); const b=rvec(r,n,-5,5); V=r.shuffle([a,a.map(x=>c*x),b]); note='One vector is a multiple of another ⇒ dependent.'; }
  else if(kind==='indep'){ n=r.int(3,4); const {A}=randRank(r,n,3,3,6); V=T_(A); note='Row reducing [v₁ v₂ v₃] gives a pivot in every column ⇒ independent.'; }
  else if(kind==='depcombo'){ n=r.int(3,4); const {A}=randRank(r,n,3,2,6); V=T_(A); for(let a=0;a<3;a++) for(let b=a+1;b<3;b++) need(rank([V[a],V[b]])===2); note='Row reducing [v₁ v₂ v₃] leaves a column without a pivot ⇒ dependent (no vector is a multiple of another, but one is a combination of the other two).'; }
  else if(kind==='subset'){ n=r.int(3,4); const {A}=randRank(r,n,3,3,6); V=T_(A).slice(0,2); note='These two vectors are not multiples of each other ⇒ independent (any subset of an independent set is independent).'; }
  else { n=r.int(3,4); const a=rvec(r,n,-4,4); const c=rnz(r,-3,3); V=[a,a.map(x=>c*x),rvec(r,n,-5,5),rvec(r,n,-5,5)]; V=r.shuffle(V); note='A superset of a dependent set is dependent: two of these vectors are multiples.'; }
  for(const v of V) if(kind!=='zero') need(v.some(x=>x!==0));
  need(new Set(V.map(String)).size===V.length); // no repeated vector (a repeated entry makes 'the set' ambiguous)
  const isDep = rank(V) < V.length;
  const answer = claimDep ? isDep : !isDep;
  return { prompt:`<p>True or false: the set {${V.map(tup).join(', ')}} in ℝ${sup(n)} is linearly <b>${claimDep?'dependent':'independent'}</b>.</p>`, kind:'tf', answer,
    hint:'First look for the quick tests: zero vector? more vectors than entries? a multiple? Otherwise row reduce.',
    solution:`<p>${note} So the set is ${isDep?'dependent':'independent'} and the statement is ${answer?'TRUE':'FALSE'}.</p>`, _d:{V, claimDep} };
}),
];

// ================================================================ 54-3  Lay 2.1–2.3
function elemRandom(r, n){
  const t = r.pick(['swap','scale','rep','rep']); const E = eyeI(n).map(x=>x.map(F.of));
  const i = r.int(0,n-1); let j = r.int(0,n-2); if(j>=i) j++;
  let d;
  if(t==='swap'){ [E[i],E[j]]=[E[j],E[i]]; d=`R${sub(i+1)} ↔ R${sub(j+1)}`; }
  else if(t==='scale'){ const c = r.pick([2,3,-2,-3,-1]); E[i][i]=F.of(c); d=`R${sub(i+1)} ← ${fs(c)}R${sub(i+1)}`; }
  else { const c = rnz(r,-4,4); E[i][j]=F.of(c); d=`R${sub(i+1)} ← R${sub(i+1)} ${c<0?'−':'+'} ${Math.abs(c)===1?'':Math.abs(c)}R${sub(j+1)}`; }
  return {E, d, t};
}
function fmatI(A){ return A.map(r=>r.map(x=>F.of(x))); }
G['54-3'] = [
mk('54-3-inv-product','54-3',0,r=>{
  const Ai = randUnimod(r,2,4), Bi = randUnimod(r,2,4);
  const ex = r.pick(['AB','ABt','BAt','AAB','AtB']);
  const A = inv(Ai), B = inv(Bi); const AiF=fmatI(Ai), BiF=fmatI(Bi);
  let X, disp, how;
  if(ex==='AB'){ X = fmul(BiF,AiF); disp='(AB)⁻¹'; how='(AB)⁻¹ = B⁻¹A⁻¹'; }
  else if(ex==='ABt'){ X = T_(fmul(BiF,AiF)); disp='((AB)ᵀ)⁻¹'; how='((AB)ᵀ)⁻¹ = ((AB)⁻¹)ᵀ = (B⁻¹A⁻¹)ᵀ'; }
  else if(ex==='BAt'){ X = fmul(T_(AiF),BiF); disp='(BAᵀ)⁻¹'; how='(BAᵀ)⁻¹ = (Aᵀ)⁻¹B⁻¹ = (A⁻¹)ᵀB⁻¹'; }
  else if(ex==='AAB'){ X = fmul(fmul(BiF,AiF),AiF); disp='(A²B)⁻¹'; how='(A·A·B)⁻¹ = B⁻¹A⁻¹A⁻¹'; }
  else { X = fmul(BiF,T_(AiF)); disp='(AᵀB)⁻¹'; how='(AᵀB)⁻¹ = B⁻¹(Aᵀ)⁻¹ = B⁻¹(A⁻¹)ᵀ'; }
  need(maxAbs(X)<=60);
  return { prompt:`<p>A and B are invertible 2×2 matrices with</p><p>A⁻¹ = ${mat(Ai)} &nbsp; B⁻¹ = ${mat(Bi)}</p><p>Compute ${disp} without finding A or B. Enter the entries row by row.</p>`,
    kind:'list', answer: ansL(X.flat()), hint:'Inverse of a product reverses the order; inverse and transpose commute.',
    solution:`<p>${how}. Multiplying the given matrices: ${disp} = ${mat(X)}. (Trap: A⁻¹B⁻¹ is wrong — matrix products don't commute.)</p>`, _d:{Ai,Bi,ex} };
}),
mk('54-3-cancel-trap','54-3',0,r=>{
  const u = rvec(r,2,-3,3), w = rvec(r,2,-3,3); need(u.some(x=>x) && w.some(x=>x));
  const A = [[u[0]*w[0],u[0]*w[1]],[u[1]*w[0],u[1]*w[1]]]; need(A.flat().filter(x=>x===0).length<=1);
  const g = gcd(w[0],w[1]); const nv = [-w[1]/g, w[0]/g];
  const B = [rvec(r,2,-5,5), rvec(r,2,-5,5)]; const z = [rnz(r,-2,2), rnz(r,-2,2)];
  const C = B.map((row,i)=>row.map((x,j)=>x+nv[i]*z[j]));
  const i = r.int(0,1), j = r.int(0,1); need(nv[i]!==0 && nv[1-i]!==0);
  const x = C[i][j];
  const Cd = C.map((row,a)=>row.map((v,b)=>(a===i&&b===j)?'x':fs(v)));
  const AB = imul(A,B);
  return { prompt:`<p>Let A = ${mat(A)}, B = ${mat(B)}, C = ${mat(Cd)}.</p><p>Find x such that AB = AC. (Notice the answer makes C ≠ B.)</p>`, kind:'num', answer:x,
    hint:'AB = AC ⇔ A(C − B) = 0, so every column of C − B must solve Ax = 0. A is singular, so cancellation fails.',
    solution:`<p>A has only one pivot (its columns are multiples of each other), so Ax = 0 has the nontrivial solutions x = t·${tup(nv)}. AB = AC ⇔ A(C − B) = 0 ⇔ each column of C − B is a multiple of ${tup(nv)}. Column ${j+1} of C − B has known entry ${fs(C[1-i][j]-B[1-i][j])} in row ${2-i}, so the multiple is t = ${fs(z[j])}, and row ${i+1} must be t·${fsp(nv[i])} = ${fs(nv[i]*z[j])}: x = ${fs(B[i][j])} + ${fsp(nv[i]*z[j])} = ${fs(x)}. Indeed AB = AC = ${mat(AB)} though B ≠ C.</p>`,
    _d:{A,B,C,i,j} };
}),
mk('54-3-inverse-3x3','54-3',1,r=>{
  const A = randUnimod(r,3,5); const Ai = inv(A); need(maxAbs(Ai)<=15); const k = r.int(1,3); const byRow = r.bool();
  const entries = byRow ? Ai[k-1] : Ai.map(x=>x[k-1]);
  return { prompt:`<p>Find the inverse of</p>${mat(A)}<p>by row reducing [A | I]. Enter <b>${byRow?'row':'column'} ${k}</b> of A⁻¹.</p>`, kind:'list', answer: ansL(entries),
    hint:'Row reduce the 3×6 matrix [A | I] until the left block is I; the right block is A⁻¹. Check AA⁻¹ = I.',
    solution:`<p>[A | I] ~ [I | A⁻¹] with A⁻¹ = </p>${mat(Ai)}<p>${byRow?'Row':'Column'} ${k}: ${tup(entries)}.</p>`, _d:{A, k, byRow} };
}),
mk('54-3-inverse-frac','54-3',1,r=>{
  const A = Array.from({length:3},()=>rvec(r,3,-3,3)); const d = det(A); need([2,3,4,5,6].includes(Math.abs(d.n)) && d.d===1);
  const Ai = inv(A); const i = r.int(0,2), j = r.int(0,2); need(!Ai[i][j].isInt());
  const cof = (a,b)=>{ const m=A.filter((_,x)=>x!==a).map(row=>row.filter((_,y)=>y!==b)); return ((a+b)%2?-1:1)*(m[0][0]*m[1][1]-m[0][1]*m[1][0]); };
  return { prompt:`<p>Let A = </p>${mat(A)}<p>Find the (${i+1}, ${j+1}) entry of A⁻¹.</p>`, kind:'num', answer: ans(Ai[i][j]),
    hint:'Column j of A⁻¹ solves Ax = eⱼ: row reduce [A | eⱼ] (or all of [A | I]) and read off entry i.',
    solution:`<p>Column ${j+1} of A⁻¹ is the solution x of Ax = e${sub(j+1)}. Row reducing [A | e${sub(j+1)}] ~ [I | x] gives x = ${tup(Ai.map(row=>row[j]))}, so (A⁻¹)${sub(i+1)}${sub(j+1)} = ${fs(Ai[i][j])}. Full inverse:</p>${mat(Ai)}`, _d:{A,i,j} };
}),
mk('54-3-matrix-eq','54-3',2,r=>{
  const form = r.pick(['AXB','XA','AX2X','AXt','conj']);
  const X = [rvec(r,2,-4,4), rvec(r,2,-4,4)]; need(X.flat().filter(x=>x!==0).length>=3);
  const A = randUnimod(r,2,4), B = randUnimod(r,2,4); const Ai = inv(A).map(x=>x.map(y=>y.n)); const Bi = inv(B).map(x=>x.map(y=>y.n));
  let disp, given, steps, C, M=null;
  if(form==='AXB'){ C = imul(imul(A,X),B); disp='AXB = C'; given=`A = ${mat(A)}, B = ${mat(B)}, C = ${mat(C)}`; steps=`X = A⁻¹CB⁻¹ with A⁻¹ = ${mat(Ai)}, B⁻¹ = ${mat(Bi)} (multiply A⁻¹ on the LEFT and B⁻¹ on the RIGHT).`; }
  else if(form==='XA'){ C = imul(X,A); disp='XA = C'; given=`A = ${mat(A)}, C = ${mat(C)}`; steps=`X = CA⁻¹ (right-multiply; A⁻¹C is wrong) with A⁻¹ = ${mat(Ai)}.`; }
  else if(form==='AX2X'){ M = A.map((row,i)=>row.map((x,j)=>x+(i===j?2:0))); C = imul(A,X); disp='MX = C + 2X'; given=`M = ${mat(M)}, C = ${mat(C)}`; steps=`MX − 2X = C ⇒ (M − 2I)X = C ⇒ X = (M − 2I)⁻¹C. Here M − 2I = ${mat(A)} with inverse ${mat(Ai)}. (Trap: writing M − 2 or factoring X on the wrong side.)`; }
  else if(form==='AXt'){ C = T_(imul(A,X)); disp='(AX)ᵀ = C'; given=`A = ${mat(A)}, C = ${mat(C)}`; steps=`AX = Cᵀ ⇒ X = A⁻¹Cᵀ, A⁻¹ = ${mat(Ai)}.`; }
  else { C = imul(imul(A,X),Ai); disp='AXA⁻¹ = C'; given=`A = ${mat(A)}, C = ${mat(C)}`; steps=`X = A⁻¹CA with A⁻¹ = ${mat(Ai)}.`; }
  return { prompt:`<p>Solve for the 2×2 matrix X: &nbsp; ${disp}, where</p><p>${given}</p><p>Enter X row by row.</p>`, kind:'list', answer:X.flat(),
    hint:'Isolate X using inverses on the correct side; never "divide" by a matrix.', solution:`<p>${steps}</p><p>X = ${mat(X)}.</p>`, _d:{form, A, B, C, M} };
}),
mk('54-3-solve-AXB','54-3',2,r=>{
  const A = randUnimod(r,3,4); const X = Array.from({length:3},()=>rvec(r,2,-3,3)); const B = imul(A,X); need(maxAbs(B)<=25);
  const Ab = A.map((row,i)=>row.concat(B[i]));
  return { prompt:`<p>Solve AX = B for the 3×2 matrix X, where</p><p>A = ${mat(A)}, B = ${mat(B)}</p><p>Enter X row by row (6 numbers).</p>`, kind:'list', answer:X.flat(),
    hint:'Row reduce [A | B] (both columns of B at once); the right block becomes X = A⁻¹B.',
    solution:`<p>AX = B means X = A⁻¹B, and row reducing [A | B] applies A⁻¹ to every column of B at once. (A⁻¹ = ${mat(inv(A))}.) [A | B] = ${mat(Ab,3)} ~ [I | X] with X = A⁻¹B = ${mat(X)}. Check: A·X = B.</p>`, _d:{A,B} };
}),
mk('54-3-elem-inverse','54-3',3,r=>{
  const e1 = elemRandom(r,3), e2 = elemRandom(r,3); const P = fmul(e2.E, e1.E); const X = inv(P);
  return { prompt:`<p>E₁ and E₂ are the elementary matrices</p><p>E₁ = ${mat(e1.E)}, E₂ = ${mat(e2.E)}</p><p>Find (E₂E₁)⁻¹. Enter its entries row by row.</p>`, kind:'list', answer: ansL(X.flat()),
    hint:'(E₂E₁)⁻¹ = E₁⁻¹E₂⁻¹, and each Eᵢ⁻¹ undoes its row operation.',
    solution:`<p>E₁ does ${e1.d}; E₂ does ${e2.d}. Their inverses undo those operations: E₁⁻¹ = ${mat(inv(e1.E))}, E₂⁻¹ = ${mat(inv(e2.E))}. (E₂E₁)⁻¹ = E₁⁻¹E₂⁻¹ = ${mat(X)}.</p>`, _d:{E1:e1.E, E2:e2.E} };
}),
mk('54-3-elem-identify','54-3',3,r=>{
  const A = Array.from({length:3},()=>rvec(r,3,-4,4)); need(rank(A)===3);
  const i = r.int(0,2); let j = r.int(0,1); if(j>=i) j++; const c = rnz(r,-3,3); need(Math.abs(c)>=2);
  const opR = (a,b,k)=>({t:'R',a,b,k}), opC = (a,b,k)=>({t:'C',a,b,k});
  const desc = o => `${o.t}${sub(o.a+1)} ← ${o.t}${sub(o.a+1)} ${o.k<0?'−':'+'} ${Math.abs(o.k)}${o.t}${sub(o.b+1)}`;
  const apply = (M,o)=>{ const X = M.map(x=>x.slice()); if(o.t==='R'){ X[o.a]=X[o.a].map((v,t)=>v+o.k*M[o.b][t]); } else { for(let t=0;t<3;t++) X[t][o.a]=M[t][o.a]+o.k*M[t][o.b]; } return X; };
  const ops = [opR(i,j,c), opR(j,i,c), opR(i,j,-c), opC(i,j,c), opC(j,i,c)];
  const B = apply(A, ops[0]);
  const same = (X,Y)=>X.every((row,a)=>row.every((v,b)=>v===Y[a][b]));
  ops.slice(1).forEach(o=>need(!same(apply(A,o),B)));
  const E = eyeI(3); E[i][j]=c;
  const o = mc(r, desc(ops[0]), ops.slice(1).map(desc));
  const opMap = {}; ops.forEach(x=>opMap[desc(x)]=x);
  return { prompt:`<p>Let A = ${mat(A)} and B = ${mat(B)}. There is an elementary matrix E with B = EA. Which row operation does E perform?</p>`, kind:'mc', ...o,
    hint:'Compare A and B row by row: which row changed, and by what multiple of which other row? Left-multiplication acts on ROWS.',
    solution:`<p>Only row ${i+1} changed: new R${sub(i+1)} − old R${sub(i+1)} = ${tup(B[i].map((v,t)=>v-A[i][t]))} = ${fs(c)}·R${sub(j+1)}. So E performs ${desc(ops[0])}, i.e. E = ${mat(E)} (I with that same operation applied). Column operations would correspond to AE, not EA.</p>`, _d:{A,B,opMap} };
}),
mk('54-3-imt','54-3',4,r=>{
  const n = r.int(3,6); const invt = r.bool();
  const FI = [`Ax = 0 has only the trivial solution`, `the columns of A span ℝ${sup(n)}`, `Aᵀ has ${n} pivot positions`, `there is an ${n}×${n} matrix C with CA = I`, `the linear map x ↦ Ax is one-to-one`, `Ax = b has at least one solution for each b in ℝ${sup(n)}`];
  const FS = [`the columns of A are linearly dependent`, `Ax = b is inconsistent for some b in ℝ${sup(n)}`, `the echelon form of A has a row of zeros`, `x ↦ Ax does not map ℝ${sup(n)} onto ℝ${sup(n)}`, `A has only ${n-1} pivot positions`, `Aᵀx = 0 has a nontrivial solution`];
  const fact = r.pick(invt?FI:FS);
  const POOL = [ // [text, true-when-invertible]
    ['A is row equivalent to the identity matrix', true, 'rowI'], ['the rows of A are linearly independent', true, 'rowsInd'],
    [`Ax = b has a unique solution for every b in ℝ${sup(n)}`, true, 'unique'], ['Ax = 0 has a nontrivial solution', false, 'nontriv'],
    ['Aᵀ is invertible', true, 'Atinv'], [`there is a b in ℝ${sup(n)} for which Ax = b has no solution`, false, 'nosol'],
    ['the columns of A form a linearly independent set', true, 'colsInd'], [`the columns of A form a basis of ℝ${sup(n)}`, true, 'basis'],
    ['the equation Ax = 0 has a free variable', false, 'free'], ['there is a nonzero x with Aᵀx = 0', false, 'AtNul'],
    [`x ↦ Ax maps ℝ${sup(n)} onto ℝ${sup(n)}`, true, 'onto'], [`there is a matrix D with AD = I`, true, 'rightInv'] ];
  const pool = POOL.filter(p=>!fact.toLowerCase().includes(p[0].slice(0,18).toLowerCase()));
  const chosen = r.sample(pool, 5);
  const correct = chosen.map((p,ix)=>(p[1]===invt)?ix:-1).filter(x=>x>=0);
  return { prompt:`<p>A is a ${n}×${n} matrix and ${fact}. Select <b>all</b> statements that must then be true.</p>`, kind:'multi',
    choices: chosen.map(p=>p[0]), answer: correct, hint:'For a SQUARE matrix the IMT statements are all equivalent: either all true (invertible) or all false (singular).',
    solution:`<p>"${fact}" ${invt?'is one of the IMT conditions, so A is invertible':'negates an IMT condition, so A is NOT invertible'}. Then every IMT statement is ${invt?'true':'false'} and every negated one ${invt?'false':'true'}:</p><ul>${chosen.map(p=>'<li>'+p[0]+' — '+((p[1]===invt)?'TRUE':'FALSE')+'</li>').join('')}</ul>`,
    _d:{n, invt, ids: chosen.map(p=>p[2])} };
}),
mk('54-3-tf-commute','54-3',5,r=>{
  const A = [rvec(r,2,-3,3), rvec(r,2,-3,3)]; need(rank(A)===2 && !(A[0][1]===0&&A[1][0]===0));
  let B; if(r.bool()){ const p=rnz(r,-2,2), q=r.int(-3,3); B = A.map((row,i)=>row.map((x,j)=>p*x+(i===j?q:0))); } else B = [rvec(r,2,-3,3), rvec(r,2,-3,3)];
  need(rank(B)===2);
  need(!B.every((row,i)=>row.every((x,j)=>x===A[i][j])));
  const AB = imul(A,B), BA = imul(B,A); const comm = AB.every((row,i)=>row.every((x,j)=>x===BA[i][j]));
  const st = r.pick(['comm','sq','diffsq','tt','inv']);
  const S = { comm:'AB = BA', sq:'(A + B)² = A² + 2AB + B²', diffsq:'(A + B)(A − B) = A² − B²', tt:'(AB)ᵀ = AᵀBᵀ', inv:'(AB)⁻¹ = A⁻¹B⁻¹' };
  const why = { comm:'compare AB and BA directly', sq:'(A+B)² = A² + AB + BA + B², equal to A²+2AB+B² iff AB = BA', diffsq:'(A+B)(A−B) = A² − AB + BA − B², equal to A²−B² iff AB = BA',
    tt:'(AB)ᵀ = BᵀAᵀ, which equals AᵀBᵀ iff (AB)ᵀ = (BA)ᵀ iff AB = BA', inv:'(AB)⁻¹ = B⁻¹A⁻¹, which equals A⁻¹B⁻¹ iff BA = AB' }[st];
  return { prompt:`<p>Let A = ${mat(A)} and B = ${mat(B)}.</p><p>True or false (for these specific matrices): ${S[st]}.</p>`, kind:'tf', answer: comm,
    hint:'Each identity reduces to whether AB = BA. Compute both products.',
    solution:`<p>${why}. Here AB = ${mat(AB)}, BA = ${mat(BA)}, so ${comm?'AB = BA and the statement is TRUE (B is a polynomial in A here, so they commute).':'AB ≠ BA and the statement is FALSE — a concrete counterexample to the "algebra rule".'}</p>`, _d:{A,B,st} };
}),
];

// ================================================================ 54-4  Lay 3.1–3.3
G['54-4'] = [
mk('54-4-cofactor4','54-4',0,r=>{
  const A = Array.from({length:4},()=>rvec(r,4,-4,4));
  const byRow = r.bool(), k = r.int(0,3); const keep = r.int(0,3);
  for(let t=0;t<4;t++) if(t!==keep && r.float()<0.85){ if(byRow) A[k][t]=0; else A[t][k]=0; }
  if(byRow) need(A[k].filter(x=>x===0).length>=2); else need(A.filter(x=>x[k]===0).length>=2);
  const d = det(A); need(!d.isZero());
  const zc = v=>v.filter(x=>x===0).length; const zk = byRow?zc(A[k]):zc(A.map(x=>x[k])); need([0,1,2,3].every(t=>zc(A[t])<=zk && zc(A.map(x=>x[t]))<=zk));
  return { prompt:`<p>Compute det A for</p>${mat(A)}<p>Choose the row or column with the most zeros.</p>`, kind:'num', answer: ans(d),
    hint:'det A = Σⱼ aᵢⱼCᵢⱼ with Cᵢⱼ = (−1)^{i+j}Mᵢⱼ. Expand along the line with most zeros; remember the checkerboard signs.',
    solution:`<p>Expanding along ${byRow?'row':'column'} ${k+1} (most zeros), only the nonzero entries contribute: ${(byRow?A[k]:A.map(x=>x[k])).map((a,t)=>a===0?null:(fs(a)+'·('+(((byRow?k+t:t+k)%2)?'−':'+')+'M'+sub(byRow?k+1:t+1)+sub(byRow?t+1:k+1)+')')).filter(Boolean).join(' + ')}. Minors: ${(byRow?A[k]:A.map(x=>x[k])).map((a,t)=>{ if(a===0) return null; const ii = byRow?k:t, jj = byRow?t:k; return 'M'+sub(ii+1)+sub(jj+1)+' = '+det3Work(minorOf(A,ii,jj)); }).filter(Boolean).join('; ')}. Total: det A = ${fs(d)}.</p>`, _d:{A} };
}),
mk('54-4-cofactor5','54-4',0,r=>{
  const A = Array.from({length:5},()=>rvec(r,5,-3,3));
  const r1 = r.int(0,4), c1 = r.int(0,4); for(let t=0;t<5;t++) if(t!==r1) A[t][c1]=0; A[r1][c1]=rnz(r,-3,3);
  let r2 = r.int(0,3); if(r2>=r1) r2++; let c2 = r.int(0,3); if(c2>=c1) c2++;
  for(let t=0;t<5;t++) if(t!==c2) A[r2][t]=0; A[r2][c2]=rnz(r,-3,3);
  const d = det(A); need(!d.isZero());
  return { prompt:`<p>Compute det A for the 5×5 matrix</p>${mat(A)}`, kind:'num', answer: ans(d),
    hint:'Find a column (or row) with a single nonzero entry and expand; repeat on the 4×4 minor, then finish the 3×3.',
    solution:`<p>Column ${c1+1} has a single nonzero entry ${fs(A[r1][c1])} in row ${r1+1}: det A = ${fs(A[r1][c1])}·(−1)^${r1+c1+2}·det(minor). In that minor, the row coming from row ${r2+1} of A has a single nonzero entry ${fs(A[r2][c2])}; expand again: in the 4×4 minor it sits in position (${r2<r1?r2+1:r2}, ${c2<c1?c2+1:c2}), sign (−1)^${(r2<r1?r2+1:r2)+(c2<c1?c2+1:c2)}. The remaining 3×3 is ${mat(minorOf(minorOf(A,r1,c1), r2<r1?r2:r2-1, c2<c1?c2:c2-1))} with determinant ${det3Work(minorOf(minorOf(A,r1,c1), r2<r1?r2:r2-1, c2<c1?c2:c2-1))}. So det A = ${fs(A[r1][c1])}·(${(r1+c1)%2?'−1':'+1'})·${fsp(A[r2][c2])}·(${((r2<r1?r2:r2-1)+(c2<c1?c2:c2-1))%2?'−1':'+1'})·${fsp(det(minorOf(minorOf(A,r1,c1), r2<r1?r2:r2-1, c2<c1?c2:c2-1)))} = ${fs(d)}.</p>`, _d:{A} };
}),
mk('54-4-rowops','54-4',1,r=>{
  const D = rnz(r,-9,9);
  const perm = r.shuffle([0,1,2]); const s = r.pick([2,3,-2,-3,-1,4]); const si = r.int(0,2);
  const M = perm.map((p,i)=>{ const row=[0,0,0]; row[p]=1; return row; });
  M[si] = M[si].map(x=>x*s);
  const ti = r.int(0,2); let tj = r.int(0,1); if(tj>=ti) tj++; const c = rnz(r,-4,4);
  M[ti] = M[ti].map((x,t)=>x+c*M[tj][t]);
  const L = [['a','b','c'],['d','e','f'],['g','h','i']];
  const entry = (i,j)=>lin([M[i][0],M[i][1],M[i][2]], [L[0][j],L[1][j],L[2][j]]);
  const Bd = [0,1,2].map(i=>[0,1,2].map(j=>entry(i,j)));
  const dM = det(M); const ansv = dM.mul(D);
  return { prompt:`<p>Given det${mat(L)} = ${fs(D)}, find</p><p>det${mat(Bd)}</p>`, kind:'num', answer: ans(ansv),
    hint:'Undo it as row operations: a swap flips the sign, scaling a row scales det, adding a multiple of another row changes nothing.',
    solution:`<p>Rows of the new matrix in terms of the old rows r₁ = (a,b,c), r₂, r₃: ${[0,1,2].map(i=>'('+lin(M[i],['r₁','r₂','r₃'])+')').join(', ')}. Replacement (adding a multiple of another row) doesn't change det; the factor ${fs(s)} multiplies det by ${fs(s)}; the row order is a permutation with sign ${fs(dM.div(s))}. Total factor = ${fs(dM)}, so det = ${fs(dM)}·${fsp(D)} = ${fs(ansv)}.</p>`, _d:{M, D} };
}),
mk('54-4-rr-det','54-4',1,r=>{
  const L = eyeI(4), U = eyeI(4).map(x=>x.slice());
  for(let i=1;i<4;i++) for(let j=0;j<i;j++) L[i][j]=r.int(-2,2);
  for(let i=0;i<4;i++){ U[i][i]=rnz(r,-3,3); for(let j=i+1;j<4;j++) U[i][j]=r.int(-3,3); }
  let A = imul(L,U); let sw = r.bool(); if(sw){ const a=r.int(1,3); [A[0],A[a]]=[A[a],A[0]]; }
  need(maxAbs(A)<=12 && A.flat().filter(x=>x===0).length<=4);
  const d = det(A); const ud = U[0][0]*U[1][1]*U[2][2]*U[3][3];
  return { prompt:`<p>Use row reduction to compute det A for</p>${mat(A)}`, kind:'num', answer: ans(d),
    hint:'Reduce to triangular form using only row replacements (and track swaps: each flips the sign). det = (±1)·product of the diagonal.',
    solution:`<p>${sw?'One row swap brings a convenient pivot to the top (sign −1). ':''}Row replacements reduce A to the upper-triangular U = ${mat(U)}, without changing det. det A = ${sw?'−':''}(${[0,1,2,3].map(i=>fs(U[i][i])).join(')(')}) = ${fs(d)}.</p>`, _d:{A} };
}),
mk('54-4-props','54-4',2,r=>{
  const n = r.int(3,4); const a = rnz(r,-4,4), b = rnz(r,-3,3); need(Math.abs(a)>1||Math.abs(b)>1);
  const tpls = [
    { disp:c=>`det(${c}Aᵀ B⁻¹)`, sc:c=>c, f:[{M:'A',t:1,e:1},{M:'B',t:0,e:-1}] },
    { disp:c=>`det(${c}A⁻¹ B²)`, sc:c=>c, f:[{M:'A',t:0,e:-1},{M:'B',t:0,e:2}] },
    { disp:c=>`det((${c}A)⁻¹ Bᵀ)`, sc:c=>fr(1,c), f:[{M:'A',t:0,e:-1},{M:'B',t:1,e:1}] },
    { disp:c=>`det(${c}B⁻¹A³B)`, sc:c=>c, f:[{M:'B',t:0,e:-1},{M:'A',t:0,e:3},{M:'B',t:0,e:1}] },
    { disp:c=>`det(${c}AᵀA B⁻¹)`, sc:c=>c, f:[{M:'A',t:1,e:1},{M:'A',t:0,e:1},{M:'B',t:0,e:-1}] },
    { disp:c=>`det((${c}Bᵀ)⁻¹ A²)`, sc:c=>fr(1,c), f:[{M:'B',t:1,e:-1},{M:'A',t:0,e:2}] },
  ];
  const tp = r.pick(tpls); const c = r.pick([2,3,-1,-2]);
  const scal = F.of(tp.sc(c));
  let v = F1; for(let t=0;t<n;t++) v = v.mul(scal);
  const pw = (x,e)=>{ let y=F1; for(let t=0;t<Math.abs(e);t++) y=y.mul(x); return e<0?F1.div(y):y; };
  for(const f of tp.f) v = v.mul(pw(F.of(f.M==='A'?a:b), f.e));
  need(Math.abs(v.n)<=100000);
  return { prompt:`<p>A and B are ${n}×${n} matrices with det A = ${fs(a)} and det B = ${fs(b)}. Compute ${tp.disp(c===-1?'−':c)}.</p>`, kind:'num', answer: ans(v),
    hint:`det is multiplicative; det(Aᵀ) = det A; det(A⁻¹) = 1/det A; det(cA) = cⁿ det A with n = ${n} (not c·det A).`,
    solution:`<p>The scalar ${fs(scal)} multiplies all ${n} rows: factor (${fs(scal)})${sup(n)} = ${fs(pw(scal,n))}. The matrix factors contribute ${tp.f.map(f=>'(det '+f.M+')'+(f.e===1?'':sup(f.e))).join('·')} (transposes don't change det). Total: ${fs(v)}.</p>`, _d:{n,a,b,scal,f:tp.f} };
}),
mk('54-4-param-quad','54-4',3,r=>{
  const n = 3; const M = Array.from({length:n},()=>rvec(r,n,-4,4));
  const [i1,i2] = r.sample([0,1,2],2); const [j1,j2] = r.sample([0,1,2],2);
  const at = h => M.map((row,a)=>row.map((x,b)=>((a===i1&&b===j1)||(a===i2&&b===j2))?h:x));
  const d0 = det(at(0)), d1 = det(at(1)), dm = det(at(-1));
  const c0 = d0, c2 = d1.add(dm).div(2).sub(d0), c1 = d1.sub(dm).div(2);
  need(!c2.isZero());
  const disc = c1.mul(c1).sub(c2.mul(c0).mul(4)); need(disc.isInt() && disc.n>0);
  const sq = Math.round(Math.sqrt(disc.n)); need(sq*sq===disc.n);
  const r1 = c1.neg().add(sq).div(c2.mul(2)), r2 = c1.neg().sub(sq).div(c2.mul(2));
  need(r1.d<=3 && r2.d<=3 && Math.abs(r1.toNum())<=12 && Math.abs(r2.toNum())<=12);
  const disp = at('h').map(row=>row.map(x=>x==='h'?'h':fs(x)));
  return { prompt:`<p>Find all values of h for which the matrix</p>${mat(disp)}<p>is <b>not</b> invertible. Enter them comma-separated.</p>`, kind:'list', unordered:true, answer: ansL([r1,r2]),
    hint:'Not invertible ⇔ det = 0. Expand (h appears twice, so det is quadratic in h) and solve.',
    solution:(()=>{ const P = at('h').map(row=>row.map(x=>x==='h'?[F0,F1]:[F.of(x)]));
      const pm=(a,b)=>{ const o=Array(a.length+b.length-1).fill(F0); a.forEach((x,i)=>b.forEach((y,j)=>{o[i+j]=o[i+j].add(x.mul(y));})); return o; };
      const pa=(a,b,c)=>{ const n=Math.max(a.length,b.length); return Array.from({length:n},(_,i)=>(a[i]||F0).add((b[i]||F0).mul(c))); };
      const ps = q=>poly(q,'h'); const es = q=>q.length>1?'('+ps(q)+')':fsp(q[0]);
      const terms = [0,1,2].map(b=>{ const mn = minorOf(P,0,b); const m2 = pa(pm(mn[0][0],mn[1][1]), pm(mn[0][1],mn[1][0]), -1); return { e:P[0][b], m2, t: pm(P[0][b], m2).map(x=>x.mul(b%2?-1:1)) }; });
      return `<p>Not invertible ⇔ det = 0. Cofactor expansion along row 1: ${terms.map((T,b)=>(b%2?'− ':b?'+ ':'')+es(T.e)+'·['+ps(T.m2)+']').join(' ')} = ${poly([c0,c1,c2],'h')}. Setting it to 0 (quadratic formula, discriminant ${fs(disc)}): h = ${fs(r1)} or h = ${fs(r2)}.</p>`; })(), _d:{M:at(null), i1,j1,i2,j2} };
}),
mk('54-4-param-lin4','54-4',3,r=>{
  const {M,i,j,h0,D,C,disp} = detLinearH(r,4);
  return { prompt:`<p>For which value of h is det A = 0, where A = </p>${mat(disp)}`, kind:'num', answer: ans(h0),
    hint:'h appears once, so det A = (cofactor of h)·h + (det with h = 0). Compute those two numbers.',
    solution:`<p>${linHWork(M,i,j,D,C)}. It vanishes for h = ${fs(D.neg())}/${fsp(C)} = ${fs(h0)}.</p>`, _d:{M,i,j} };
}),
mk('54-4-area','54-4',4,r=>{
  const P = rvec(r,2,-4,4), u = rvec(r,2,-4,4), v = rvec(r,2,-4,4); const du = u[0]*v[1]-u[1]*v[0]; need(du!==0);
  const A = [rvec(r,2,-4,4), rvec(r,2,-4,4)]; const dA = A[0][0]*A[1][1]-A[0][1]*A[1][0]; need(dA!==0);
  const V = [P, [P[0]+u[0],P[1]+u[1]], [P[0]+u[0]+v[0],P[1]+u[1]+v[1]], [P[0]+v[0],P[1]+v[1]]];
  const area = Math.abs(du*dA);
  return { prompt:`<p>A parallelogram has vertices ${V.map(tup).join(', ')} (in order). Let T(x) = Ax with A = ${mat(A)}. Find the area of the image T(parallelogram).</p>`, kind:'num', answer: area,
    hint:'Translate a vertex to the origin to get the edge vectors; area = |det[edges]|. Then area(T(S)) = |det A|·area(S).',
    solution:`<p>Edges from ${tup(P)}: ${tup(u)} and ${tup(v)}; area = |det[${tup(u)} ${tup(v)}]| = |${du}| = ${Math.abs(du)}. det A = ${fs(dA)}. Image area = |${fs(dA)}|·${Math.abs(du)} = ${area}.</p>`, _d:{A, V} };
}),
mk('54-4-volume','54-4',4,r=>{
  const V = Array.from({length:3},()=>rvec(r,3,-3,3)); const dv = det(T_(V)); need(!dv.isZero());
  const useT = r.bool(); let A = null, dA = F1; if(useT){ A = Array.from({length:3},()=>rvec(r,3,-2,2)); dA = det(A); need(!dA.isZero() && Math.abs(dA.n)<=12); }
  const vol = Math.abs(dv.mul(dA).n);
  return { prompt:`<p>A parallelepiped S has one vertex at the origin and adjacent vertices ${V.map(tup).join(', ')}.${useT?` Let T(x) = Ax with A = ${mat(A)}.`:''} Find the volume of ${useT?'T(S)':'S'}.</p>`, kind:'num', answer: vol,
    hint:'Volume = |det[v₁ v₂ v₃]|; under T it gets multiplied by |det A|.',
    solution:`<p>det[v₁ v₂ v₃] = ${fs(dv)} ⇒ vol(S) = ${Math.abs(dv.n)}.${useT?` det A = ${fs(dA)} ⇒ vol(T(S)) = |${fs(dA)}|·${Math.abs(dv.n)} = ${vol}.`:''}</p>`, _d:{V, A} };
}),
mk('54-4-cramer','54-4',5,r=>{
  const n = r.pick([2,3,3]); const A = Array.from({length:n},()=>rvec(r,n,-4,5)); const d = det(A);
  need(!d.isZero() && Math.abs(d.n)<=40 && A.flat().filter(x=>x===0).length<=(n===3?3:1));
  const b = rvec(r,n,-6,6); need(b.filter(x=>x!==0).length>=2);
  const i = r.int(0,n-1); const Ai = A.map((row,k)=>row.map((x,j)=>j===i?b[k]:x)); const di = det(Ai); const xi = di.div(d);
  need(!di.isZero() && xi.d<=15 && Math.abs(xi.n)<=60);
  const nm = ['x₁','x₂','x₃'][i];
  return { prompt:`<p>Use Cramer's rule to find ${nm} in the solution of Ax = b, where</p><p>A = ${mat(A)} and b = ${col(b)}</p>`, kind:'num', answer: ans(xi),
    hint:"xᵢ = det Aᵢ(b)/det A, where Aᵢ(b) is A with column i replaced by b. Compute det A first: the rule needs det A ≠ 0.",
    solution:`<p>det A = ${detNWork(A)} ≠ 0. Replace column ${i+1} of A by b: A${sub(i+1)}(b) = ${mat(Ai)}, and det A${sub(i+1)}(b) = ${detNWork(Ai)}. So ${nm} = ${fs(di)}/${fs(d)} = ${fs(xi)}.</p>`, _d:{A,b,i} };
}),
];

// ================================================================ 54-5  Lay 4.1–4.2
const R_ = () => Math.round((Math.random()*10-5)*1000)/1000 || 1.3;
function subspacePool(r){
  const P = [];
  { const a=rnz(r,-4,4), b=r.int(-4,4), c=r.int(-4,4), d=r.bool()?0:rnz(r,-6,6);
    P.push({ t:`{(x, y, z) ∈ ℝ³ : ${lin([a,b,c],['x','y','z'])} = ${fs(d)}}`, sub:d===0, why:d===0?'it is Nul of a 1×3 matrix':'the zero vector does not satisfy the equation (0 ≠ '+fs(d)+')',
      mem:v=>Math.abs(a*v[0]+b*v[1]+c*v[2]-d)<1e-7, smp:()=>{ const y=R_(), z=R_(); return [(d-b*y-c*z)/a, y, z]; } }); }
  P.push({ t:'{(x, y, z) ∈ ℝ³ : xy = 0}', sub:false, why:'(1,0,0) and (0,1,0) are in it but their sum (1,1,0) is not', mem:v=>Math.abs(v[0]*v[1])<1e-7, smp:()=>{ const v=[R_(),R_(),R_()]; v[Math.random()<0.5?0:1]=0; return v; } });
  P.push({ t:'{(x, y, z) ∈ ℝ³ : x ≥ 0}', sub:false, why:'not closed under scalar multiplication: (1,0,0) is in it but (−1)(1,0,0) is not', mem:v=>v[0]>=-1e-12, smp:()=>[Math.abs(R_()),R_(),R_()] });
  { const k = rnz(r,-3,3); P.push({ t:`{(x, y, z) ∈ ℝ³ : z = ${k===1?'':k===-1?'−':fs(k)}x²}`, sub:false, why:'not closed under scalar multiplication (the condition is not linear): (1,0,'+fs(k)+') is in it but 2·(1,0,'+fs(k)+') is not', mem:v=>Math.abs(v[2]-k*v[0]*v[0])<1e-7, smp:()=>{ const x=R_(); return [x,R_(),k*x*x]; } }); }
  { const u=rvec(r,3,-3,3), w=rvec(r,3,-3,3); need(rank([u,w])===2); const inSpan = r.int(0,2)===0;
    const c0 = inSpan ? u.map((x,i)=>r.int(-2,2)*0 + rnz(r,1,1)*x + w[i]) : rvec(r,3,-3,3); if(!inSpan) need(rank([u,w,c0])===3); need(c0.some(x=>x!==0));
    const comp = [0,1,2].map(i=>lin([u[i],w[i],c0[i]],['s','t','']));
    P.push({ t:`{(${comp.join(', ')}) : s, t ∈ ℝ}`, sub:inSpan, why: inSpan?'the constant vector '+tup(c0)+' = u + w already lies in Span{u, w}, so this is just Span{'+tup(u)+', '+tup(w)+'} (shift s → s − 1, t → t − 1) — a subspace (trap!)':'it is a plane shifted by '+tup(c0)+', which is not in Span{'+tup(u)+', '+tup(w)+'}; 0 is not in the set',
      mem:v=>{ const d=v.map((x,i)=>x-c0[i]); const M=[u,w,d]; const det3 = M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]); return Math.abs(det3)<1e-6; },
      smp:()=>{ const s=R_(), t=R_(); return [0,1,2].map(i=>s*u[i]+t*w[i]+c0[i]); } }); }
  { const a=rnz(r,-3,3); P.push({ t:`{p ∈ ℙ₂ : p(${fs(a)}) = 0}`, sub:true, why:'evaluation p ↦ p('+fs(a)+') is linear, and this is its kernel', mem:v=>Math.abs(v[0]+v[1]*a+v[2]*a*a)<1e-7, smp:()=>{ const x=R_(), y=R_(); return [-a*x, x-a*y, y]; } }); }
  { const a=r.int(-3,3), k=rnz(r,-4,4); P.push({ t:`{p ∈ ℙ₂ : p(${fs(a)}) = ${fs(k)}}`, sub:false, why:'the zero polynomial has p('+fs(a)+') = 0 ≠ '+fs(k), mem:v=>Math.abs(v[0]+v[1]*a+v[2]*a*a-k)<1e-7, smp:()=>{ const x=R_(), y=R_(); return [k-a*x, x-a*y, y]; } }); }
  { const a=rnz(r,1,3); P.push({ t:`{p ∈ ℙ₂ : p(0) = p(${a})}`, sub:true, why:'it is the kernel of the linear map p ↦ p(0) − p('+a+')', mem:v=>Math.abs(v[1]*a+v[2]*a*a)<1e-7, smp:()=>{ const c=R_(), b=R_(); return [c, -a*b, b]; } }); }
  P.push({ t:'{p ∈ ℙ₂ : p has degree exactly 2}', sub:false, why:'the zero polynomial is not in it (also t² + (−t²) = 0 leaves the set)', mem:v=>Math.abs(v[2])>1e-12, smp:()=>[R_(),R_(),R_()] });
  P.push({ t:'{A ∈ M₂ₓ₂ : Aᵀ = A}', sub:true, why:'(A+B)ᵀ = Aᵀ+Bᵀ and (cA)ᵀ = cAᵀ, and 0 is symmetric', mem:v=>Math.abs(v[1]-v[2])<1e-9, smp:()=>{ const b=R_(); return [R_(),b,b,R_()]; } });
  P.push({ t:'{A ∈ M₂ₓ₂ : trace A = 0}', sub:true, why:'trace is linear; this is its kernel', mem:v=>Math.abs(v[0]+v[3])<1e-9, smp:()=>{ const a=R_(); return [a,R_(),R_(),-a]; } });
  P.push({ t:'{A ∈ M₂ₓ₂ : det A = 0}', sub:false, why:'[1 0; 0 0] and [0 0; 0 1] are singular but their sum I is not', mem:v=>Math.abs(v[0]*v[3]-v[1]*v[2])<1e-7, smp:()=>{ const x=[R_(),R_()], y=[R_(),R_()]; return [x[0]*y[0],x[0]*y[1],x[1]*y[0],x[1]*y[1]]; } });
  P.push({ t:'{A ∈ M₂ₓ₂ : A is invertible}', sub:false, why:'the zero matrix is not invertible', mem:v=>Math.abs(v[0]*v[3]-v[1]*v[2])>1e-12, smp:()=>[R_()+9,R_(),R_(),R_()+9] });
  P.push({ t:'{f ∈ C[0,1] : ∫₀¹ f(t) dt = 0}', sub:true, why:'integration is linear; this is its kernel', mem:v=>Math.abs(v[0]+v[1]/2+v[2]/3+v[3]/4)<1e-7, smp:()=>{ const v=[0,R_(),R_(),R_()]; v[0]=-(v[1]/2+v[2]/3+v[3]/4); return v; } });
  { const k=rnz(r,1,3); P.push({ t:`{f ∈ C[0,1] : f(0) = ${k===1?'':k}f(1) + 1}`, sub:false, why:'the zero function gives 0 = 1, false', mem:v=>Math.abs(v[0]-k*(v[0]+v[1]+v[2]+v[3])-1)<1e-7, smp:()=>{ const v=[0,R_(),R_(),R_()]; if(k===1){ v[1]=-(v[2]+v[3])-1; v[0]=R_(); } else v[0]=(k*(v[1]+v[2]+v[3])+1)/(1-k); return v; } }); }
  return P;
}
G['54-5'] = [
mk('54-5-subspace-multi','54-5',0,r=>{
  const P = subspacePool(r); const ch = r.sample(P,5); need(ch.some(x=>x.sub) && ch.some(x=>!x.sub));
  return { prompt:`<p>Select <b>all</b> sets that are subspaces (of ℝ³, ℙ₂, M₂ₓ₂ or C[0,1] respectively).</p>`, kind:'multi', choices: ch.map(x=>x.t), answer: ch.map((x,i)=>x.sub?i:-1).filter(i=>i>=0),
    hint:'Check (i) 0 is in the set, (ii) closed under +, (iii) closed under scalars. Kernels of linear maps are always subspaces; a single counterexample kills one.',
    solution:'<ul>'+ch.map(x=>`<li>${x.t}: ${x.sub?'SUBSPACE':'NOT a subspace'} — ${x.why}.</li>`).join('')+'</ul>', _d:{sets: ch} };
}),
mk('54-5-nul-basis','54-5',1,r=>{
  const m = r.int(3,4), n = 5, rk = r.int(2,3); const {A, piv} = randRank(r,m,n,rk,9);
  const {free, vecs, R} = nullBasis(A); const k = r.int(0,free.length-1);
  return { prompt:`<p>Find a basis for Nul A, where</p>${mat(A)}<p>Use the standard free-variable method: the basis vector belonging to a free variable xⱼ has xⱼ = 1 and the other free variables 0. Enter the basis vector belonging to <b>x${sub(free[k]+1)}</b>.</p>`,
    kind:'list', answer: ansL(vecs[k]), hint:'Row reduce A to RREF, solve Ax = 0 for the basic variables, and write x as a combination of free variables.',
    solution:`<p>RREF(A) = ${mat(R)} ⇒ free variables ${free.map(f=>'x'+sub(f+1)).join(', ')}. General solution x = ${free.map((f,i)=>'x'+sub(f+1)+tup(vecs[i])).join(' + ')}. Basis of Nul A: {${vecs.map(tup).join(', ')}}, dim Nul A = ${free.length}.</p>`, _d:{A, free, fj:free[k]} };
}),
mk('54-5-col-basis','54-5',1,r=>{
  const m = 4, n = 5, rk = 3; const {A, piv} = randRank(r,m,n,rk,9); const {R} = rref(A);
  const cols = T_(A), rcols = T_(R.map(x=>x.map(y=>y.n)));
  const nonp = [0,1,2,3,4].filter(j=>!piv.includes(j));
  const sets = {};
  const show = (vs)=>'{'+vs.map(tup).join(', ')+'}';
  const corr = show(piv.map(p=>cols[p])); sets[corr] = piv.map(p=>cols[p]);
  const trap = show(piv.map(p=>rcols[p])); sets[trap] = piv.map(p=>rcols[p]);
  need(rank(A.map((row,i)=>row.concat(piv.map(p=>rcols[p][i])))) > rk);
  let bad = null; for(let t=0;t<30 && !bad;t++){ const s = r.sample([0,1,2,3,4],3).sort(); if(rank(s.map(j=>cols[j]))<3) bad = s; }
  need(bad); const d2 = show(bad.map(j=>cols[j])); sets[d2] = bad.map(j=>cols[j]);
  const d3 = show(cols); sets[d3] = cols;
  const d4s = piv.slice(0,2).map(p=>cols[p]); const d4 = show(d4s); sets[d4] = d4s;
  const o = mc(r, corr, [trap, d2, d3, d4]);
  return { prompt:`<p>A = </p>${mat(A)}<p>row reduces to</p>${mat(R)}<p>Which set is a basis for Col A?</p>`, kind:'mc', ...o,
    hint:'Pivot columns of the ORIGINAL A form a basis for Col A. Row operations change the column space, so RREF columns don\'t work.',
    solution:`<p>Pivots are in columns ${piv.map(p=>p+1).join(', ')}, so a basis of Col A is columns ${piv.map(p=>p+1).join(', ')} of A itself: ${corr}. The RREF columns ${trap} span Col(RREF), a different subspace (all its vectors have last entry 0). All five columns are dependent; two vectors can't span a 3-dimensional space; and ${d2} is dependent.</p>`, _d:{A, sets} };
}),
mk('54-5-kernel-poly','54-5',2,r=>{
  const v = r.pick(['two','deriv','three']);
  let pr, ker, kdesc, deg, pts;
  if(v==='two'){ const [a,b] = r.sample([-3,-2,-1,0,1,2,3,4],2); deg=2; pr=`T: ℙ₂ → ℝ², T(p) = (p(${fs(a)}), p(${fs(b)}))`; ker=[a*b, -(a+b), 1]; pts=[a,b]; kdesc=`(t ${a<0?'+':'−'} ${Math.abs(a)})(t ${b<0?'+':'−'} ${Math.abs(b)})`; }
  else if(v==='deriv'){ const a = rnz(r,-3,3); deg=2; pr=`T: ℙ₂ → ℝ², T(p) = (p(${fs(a)}), p′(${fs(a)}))`; ker=[a*a,-2*a,1]; pts=[a]; kdesc=`(t ${a<0?'+':'−'} ${Math.abs(a)})²`; }
  else { const [a,b,c] = r.sample([-2,-1,0,1,2,3],3); deg=3; pr=`T: ℙ₃ → ℝ³, T(p) = (p(${fs(a)}), p(${fs(b)}), p(${fs(c)}))`; ker=[-a*b*c, a*b+a*c+b*c, -(a+b+c), 1]; pts=[a,b,c]; kdesc=`(t ${a<0?'+':'−'} ${Math.abs(a)})(t ${b<0?'+':'−'} ${Math.abs(b)})(t ${c<0?'+':'−'} ${Math.abs(c)})`; }
  return { prompt:`<p>Let ${pr}. T is linear and its kernel is one-dimensional, spanned by a monic polynomial of degree ${deg}. Enter its coefficients c₀, c₁, …, c${sub(deg)} (constant term first).</p>`,
    kind:'list', answer:ker, hint:'p is in the kernel iff each listed condition gives 0 — i.e. p has those roots (a double root if p and p′ both vanish).',
    solution:`<p>T(p) = 0 forces ${v==='deriv'?'a double root at '+fs(-ker[1]/2):'roots at each evaluation point'}, so ker T = Span{${kdesc}} = Span{${poly(ker)}}. By rank–nullity, dim range T = ${deg+1} − 1 = ${deg} = dim of the codomain, so T is onto. Coefficients: ${tup(ker)}.</p>`, _d:{v, pts, deg} };
}),
mk('54-5-is-linear','54-5',2,r=>{
  const a = rnz(r,-3,3), b = r.int(-3,3), k = rnz(r,-4,4), c = rnz(r,2,4);
  const POOL = [
    {t:`T: ℙ₂ → ℝ², T(p) = (p(${fs(a)}), p′(${fs(b)}))`, lin:true, dim:3, f:p=>[p[0]+p[1]*a+p[2]*a*a, p[1]+2*p[2]*b]},
    {t:`T: ℙ₂ → ℙ₃, T(p) = t·p(t)`, lin:true, dim:3, f:p=>[0,p[0],p[1],p[2]]},
    {t:`T: ℙ₂ → ℙ₂, T(p) = p(t + 1) − p(t)`, lin:true, dim:3, f:p=>[p[1]+p[2], 2*p[2], 0]},
    {t:`T: M₂ₓ₂ → M₂ₓ₂, T(A) = A − Aᵀ`, lin:true, dim:4, f:m=>[0,m[1]-m[2],m[2]-m[1],0]},
    {t:`T: ℝ³ → ℝ², T(x₁,x₂,x₃) = (${lin([1,a],['x₁','x₂'])}, ${lin([c,1],['x₃','x₁'])})`, lin:true, dim:3, f:x=>[x[0]+a*x[1], c*x[2]+x[0]]},
    {t:`T: ℙ₂ → ℝ, T(p) = p(${fs(a)})·p(${fs(b)})`, lin:false, dim:3, f:p=>[(p[0]+p[1]*a+p[2]*a*a)*(p[0]+p[1]*b+p[2]*b*b)]},
    {t:`T: ℙ₂ → ℙ₂, T(p) = p + ${fs(Math.abs(k))}`, lin:false, dim:3, f:p=>[p[0]+Math.abs(k),p[1],p[2]]},
    {t:`T: ℝ² → ℝ², T(x₁,x₂) = (x₁ ${k<0?'−':'+'} ${Math.abs(k)}, x₂)`, lin:false, dim:2, f:x=>[x[0]+k,x[1]]},
    {t:`T: M₂ₓ₂ → ℝ, T(A) = det A`, lin:false, dim:4, f:m=>[m[0]*m[3]-m[1]*m[2]]},
    {t:`T: ℝ² → ℝ², T(x₁,x₂) = (|x₁|, x₂)`, lin:false, dim:2, f:x=>[Math.abs(x[0]),x[1]]},
    {t:`T: ℝ² → ℝ, T(x₁,x₂) = ${fs(c)}x₁ − x₂²`, lin:false, dim:2, f:x=>[c*x[0]-x[1]*x[1]]},
    {t:`T: ℙ₂ → ℝ, T(p) = ∫₀${sup(c)} p(t) dt`, lin:true, dim:3, f:p=>[p[0]*c+p[1]*c*c/2+p[2]*c*c*c/3]},
  ];
  const ch = r.sample(POOL,5); need(ch.some(x=>x.lin) && ch.some(x=>!x.lin));
  return { prompt:'<p>Select <b>all</b> maps that are linear transformations.</p>', kind:'multi', choices: ch.map(x=>x.t), answer: ch.map((x,i)=>x.lin?i:-1).filter(i=>i>=0),
    hint:'Linear ⇔ T(u+v) = T(u)+T(v) and T(cu) = cT(u). Quick test: T(0) must be 0. Products, absolute values, squares and added constants break linearity.',
    solution:'<ul>'+ch.map(x=>`<li>${x.t}: ${x.lin?'linear (built from evaluations/derivatives/integrals/matrix operations, each linear)':'NOT linear ('+(/\+ \d|x₁ [−+] \d/.test(x.t)?'T(0) ≠ 0':'fails T(cu) = cT(u): take c = −1')+')'}</li>`).join('')+'</ul>', _d:{maps: ch} };
}),
mk('54-5-in-nul-col','54-5',3,r=>{
  const {A} = randRank(r,3,3,2,9); const {vecs} = nullBasis(A); const nv = vecs[0]; need(nv.every(x=>x.isInt()));
  const uIn = r.bool(), wIn = r.bool();
  const u = uIn ? nv.map(x=>x.n*rnz(r,-2,2)) : rvec(r,3,-4,4); const w = wIn ? imv(A, rvec(r,3,-2,2)) : rvec(r,3,-6,6);
  need(u.some(x=>x) && w.some(x=>x));
  const inN = v=>imv(A,v).every(x=>x===0), inC = v=>rank(A.map((row,i)=>row.concat([v[i]])))===2;
  const st = [['u is in Nul A', inN(u)], ['u is in Col A', inC(u)], ['w is in Nul A', inN(w)], ['w is in Col A', inC(w)]];
  return { prompt:`<p>Let A = ${mat(A)}, u = ${tup(u)}, w = ${tup(w)}. Select <b>all</b> true statements.</p>`, kind:'multi', choices: st.map(x=>x[0]), answer: st.map((x,i)=>x[1]?i:-1).filter(i=>i>=0),
    hint:'Nul A: just compute Av (is it 0?). Col A: is Ax = v consistent? (row reduce [A | v]).',
    solution:`<p>Au = ${tup(imv(A,u))} ⇒ u ${inN(u)?'∈':'∉'} Nul A. Aw = ${tup(imv(A,w))} ⇒ w ${inN(w)?'∈':'∉'} Nul A. A has rank 2, so Col A is a plane. Row reducing: [A | u] ~ ${mat(rref(A.map((row,i)=>row.concat([u[i]]))).R,3)} ⇒ u ${inC(u)?'∈ Col A (consistent)':'∉ Col A (pivot in the last column)'}; [A | w] ~ ${mat(rref(A.map((row,i)=>row.concat([w[i]]))).R,3)} ⇒ w ${inC(w)?'∈ Col A (consistent)':'∉ Col A (pivot in the last column)'}.</p>`, _d:{A,u,w} };
}),
mk('54-5-col-param','54-5',3,r=>{
  const {A} = randRank(r,3,4,2,8); const cs = T_(A); let n0=null;
  for(let a=0;a<4 && !n0;a++) for(let b=a+1;b<4 && !n0;b++){ const c = cross(cs[a],cs[b]); if(c.some(x=>x!==0)) n0=c; }
  need(n0 && n0[2]!==0); const w1 = r.int(-6,6), w2 = r.int(-6,6); const h0 = fr(-(n0[0]*w1+n0[1]*w2), n0[2]);
  return { prompt:`<p>Let A = ${mat(A)}. For what value of h is w = (${fs(w1)}, ${fs(w2)}, h) in Col A?</p>`, kind:'num', answer: ans(h0),
    hint:'w ∈ Col A ⇔ Ax = w is consistent. Row reduce [A | w]; rank A = 2, so a zero row appears whose augmented entry must vanish.',
    solution:`<p>A has rank 2, so Col A is a plane through 0 with normal vector n = ${tup(n0)} (cross product of two independent columns). w ∈ Col A ⇔ n·w = 0: ${fs(n0[0])}·${fsp(w1)} + ${fsp(n0[1])}·${fsp(w2)} + ${fsp(n0[2])}h = 0 ⇒ h = ${fs(h0)}. (Row reducing [A | w] gives the same condition.)</p>`, _d:{A,w1,w2} };
}),
mk('54-5-tf','54-5',4,r=>{
  const st = r.pick(['axb','col','nul','line','poly']);
  let text, truth, why, d = {st};
  if(st==='axb'){ const {A} = randRank(r,2,3,2,6); const b = r.bool()? [0,0] : rvec(r,2,-5,5); d.A=A; d.b=b;
    text = `The solution set of Ax = b, with A = ${mat(A)} and b = ${tup(b)}, is a subspace of ℝ³.`; truth = b.every(x=>x===0);
    why = truth ? 'b = 0, so the solution set is Nul A — a subspace.' : 'b ≠ 0, so x = 0 is not a solution: the set is a translate of Nul A, not a subspace.'; }
  else if(st==='col' || st==='nul'){ const m = r.int(2,5); let n = r.int(2,5); if(n===m) n++; const k = r.bool()? (st==='col'?m:n) : (st==='col'?n:m); d.m=m; d.n=n; d.k=k;
    text = `For any ${m}×${n} matrix A, ${st==='col'?'Col A':'Nul A'} is a subspace of ℝ${sup(k)}.`; truth = st==='col' ? k===m : k===n;
    why = st==='col' ? `Col A consists of vectors Ax ∈ ℝ${sup(m)} (one entry per ROW), so it lives in ℝ${sup(m)}.` : `Nul A consists of x with Ax = 0, x ∈ ℝ${sup(n)} (one entry per COLUMN).`; }
  else if(st==='line'){ const m = rnz(r,-4,4), c = r.bool()?0:rnz(r,-4,4); d.c=c; text = `The line {(x, y) : y = ${lin([m,c],['x',''])}} is a subspace of ℝ².`; truth = c===0; why = c===0?'it passes through the origin: it is Span{(1, '+fs(m)+')}.':'it does not contain (0, 0).'; }
  else { const n = r.int(2,4), a = r.int(-2,2), c = r.bool()?0:rnz(r,-3,3); d.c=c; text = `{p ∈ ℙ${sub(n)} : p(${fs(a)}) = ${fs(c)}} is a subspace of ℙ${sub(n)}.`; truth = c===0; why = c===0?'it is the kernel of the linear map p ↦ p('+fs(a)+').':'the zero polynomial is not in it.'; }
  return { prompt:`<p>True or false: ${text}</p>`, kind:'tf', answer: truth, hint:'Subspace test: contains 0, closed under + and scalar multiplication. Col A ⊆ ℝ^(#rows), Nul A ⊆ ℝ^(#cols).',
    solution:`<p>${truth?'TRUE':'FALSE'}: ${why}</p>`, _d:d };
}),
];

// ================================================================ 54-6  Lay 4.3–4.6
G['54-6'] = [
mk('54-6-is-basis','54-6',0,r=>{
  const n = r.int(3,4); const k = r.pick([n-1,n,n,n+1]); const rk = r.int(Math.max(1,Math.min(n,k)-1), Math.min(n,k));
  const {A} = randRank(r,n,k,rk,7); const V = T_(A); for(const v of V) need(v.some(x=>x));
  for(let a=0;a<k;a++) for(let b=a+1;b<k;b++) need(rank([V[a],V[b]])===2);
  const ind = rk===k, span = rk===n;
  const L = [`A basis of ℝ${sup(n)}`, `Linearly independent but does not span ℝ${sup(n)}`, `Spans ℝ${sup(n)} but is linearly dependent`, `Neither linearly independent nor spanning ℝ${sup(n)}`];
  const correct = L[ind&&span?0:ind?1:span?2:3]; const o = mc(r, correct, L.filter(x=>x!==correct));
  return { prompt:`<p>Classify the set {${V.map(tup).join(', ')}} in ℝ${sup(n)}.</p>`, kind:'mc', ...o,
    hint:'Matrix with these columns: independent ⇔ pivot in every column; spans ⇔ pivot in every row. Basis ⇔ both.',
    solution:`<p>RREF of [v₁ … v${sub(k)}] = ${mat(rref(A).R)}: ${rk} pivots, ${k} columns, ${n} rows. ${ind?'Pivot in every column ⇒ independent.':'Some column lacks a pivot ⇒ dependent.'} ${span?'Pivot in every row ⇒ spans.':'Some row lacks a pivot ⇒ does not span.'} Answer: ${correct}.</p>`, _d:{V, n, correct} };
}),
mk('54-6-basis-param','54-6',0,r=>{
  const {M,i,j,h0,D,C,disp} = detLinearH(r,3); // row i = coefficients of p_{i+1}
  const nm = ['','t','t²'];
  const pstr = M.map((row,a)=>{ let s=''; row.forEach((c,b)=>{ if(a===i&&b===j){ s += (s?' + ':'')+'h'+nm[b]; return; } if(c===0) return; const body = (Math.abs(c)===1&&b>0)?nm[b]:Math.abs(c)+nm[b]; s += s ? (c<0?' − ':' + ')+body : (c<0?'−':'')+body; }); return s||'0'; });
  return { prompt:`<p>Let p₁ = ${pstr[0]}, p₂ = ${pstr[1]}, p₃ = ${pstr[2]} in ℙ₂. For which value of h is {p₁, p₂, p₃} <b>not</b> a basis of ℙ₂?</p>`, kind:'num', answer: ans(h0),
    hint:'Use coordinate vectors relative to {1, t, t²}: three polynomials form a basis of ℙ₂ ⇔ the 3×3 matrix of their coordinate vectors is invertible.',
    solution:`<p>Coordinate vectors (constant, t, t²) as columns give a 3×3 matrix; its transpose, with the coefficient lists of p₁, p₂, p₃ as rows, is ${matS(disp)} and has the same determinant (det Aᵀ = det A). ${linHWork(M,i,j,D,C)}. Since dim ℙ₂ = 3, the set is a basis ⇔ det ≠ 0 ⇔ h ≠ ${fs(h0)}.</p>`, _d:{M,i,j} };
}),
mk('54-6-coords-Rn','54-6',1,r=>{
  const B = randUnimod(r,3,4); const c = rvec(r,3,-4,4); need(c.filter(x=>x).length>=2); const x = imv(B,c); need(maxAbs([x])<=30);
  const bs = T_(B);
  return { prompt:`<p>B = {b₁, b₂, b₃} with b₁ = ${tup(bs[0])}, b₂ = ${tup(bs[1])}, b₃ = ${tup(bs[2])} is a basis of ℝ³. Find [x]_B for x = ${tup(x)}.</p>`, kind:'list', answer:c,
    hint:'Solve P_B c = x where P_B = [b₁ b₂ b₃]: row reduce [b₁ b₂ b₃ | x].', solution:`<p>Row reduce [P_B | x] = ${aug(B,x)} to [I | c] with c = ${tup(c)}. Check: ${fs(c[0])}b₁ + ${fsp(c[1])}b₂ + ${fsp(c[2])}b₃ = x.</p>`, _d:{B,x} };
}),
mk('54-6-coords-poly','54-6',1,r=>{
  const Bm = randUnimod(r,3,3); const c = rvec(r,3,-3,3); need(c.filter(x=>x).length>=2); const p = imv(Bm,c);
  const bs = T_(Bm); need(bs.every(v=>v.filter(x=>x).length>=1));
  return { prompt:`<p>B = {${bs.map(v=>poly(v)).join(', ')}} is a basis of ℙ₂. Find the coordinate vector [p]_B of p(t) = ${poly(p)}.</p>`, kind:'list', answer:c,
    hint:'Write p = c₁b₁ + c₂b₂ + c₃b₃ and match coefficients of 1, t, t² — a 3×3 linear system (coordinate isomorphism with ℝ³).',
    solution:`<p>Matching coefficients of 1, t, t² gives the system with augmented matrix ${aug(Bm,p)}, whose solution is c = ${tup(c)}. Check: ${c.map((ci,i)=>fsp(ci)+'('+poly(bs[i])+')').join(' + ')} = ${poly(p)}.</p>`, _d:{Bm,p} };
}),
mk('54-6-rank-abstract','54-6',2,r=>{
  const m = r.int(3,9), n = r.int(3,9); const rk = r.int(1, Math.min(m,n)); const k = n-rk;
  const giv = r.pick(['nul','rank','nulT']); const ask = r.pick(['rank','nul','nulT','row'].filter(x=>x!==giv));
  const val = { rank:rk, nul:k, nulT:m-rk, row:rk };
  const G_ = { nul:`dim Nul A = ${k}`, rank:`rank A = ${rk}`, nulT:`dim Nul Aᵀ = ${m-rk}` }[giv];
  const Q_ = { rank:'rank A', nul:'dim Nul A', nulT:'dim Nul Aᵀ', row:'dim Row A' }[ask];
  return { prompt:`<p>A is a ${m}×${n} matrix with ${G_}. Find ${Q_}.</p>`, kind:'num', answer: val[ask],
    hint:'rank A = dim Col A = dim Row A; rank + dim Nul A = #columns; for Aᵀ, rank + dim Nul Aᵀ = #rows.',
    solution:`<p>From ${G_}: rank A = ${rk} (rank + dim Nul A = n = ${n}; rank + dim Nul Aᵀ = m = ${m}). Hence dim Nul A = ${k}, dim Row A = ${rk}, dim Nul Aᵀ = ${m-rk}. ${Q_} = ${val[ask]}.</p>`, _d:{m,n,rk,ask} };
}),
mk('54-6-rank-matrix','54-6',2,r=>{
  const m = 4, n = r.int(5,6), rk = r.int(2,3); const {A} = randRank(r,m,n,rk,9);
  return { prompt:`<p>For A = </p>${mat(A)}<p>find rank A, dim Nul A, and dim Nul Aᵀ (enter the three numbers in that order).</p>`, kind:'list', answer:[rk, n-rk, m-rk],
    hint:'Row reduce to count pivots; then rank + dim Nul A = n and rank + dim Nul Aᵀ = m.', solution:`<p>RREF(A) = ${mat(rref(A).R)} has ${rk} pivots ⇒ rank A = ${rk}, dim Nul A = ${n} − ${rk} = ${n-rk}, dim Nul Aᵀ = ${m} − ${rk} = ${m-rk}.</p>`, _d:{A} };
}),
mk('54-6-change-basis','54-6',3,r=>{
  const C = randUnimod(r,2,5); const B = [rvec(r,2,-5,5), rvec(r,2,-5,5)]; need(det(B).n!==0);
  const P = fmul(inv(C), B); const cs = T_(C), bs = T_(B);
  return { prompt:`<p>Let B = {b₁, b₂}, C = {c₁, c₂} be bases of ℝ² with b₁ = ${tup(bs[0])}, b₂ = ${tup(bs[1])}, c₁ = ${tup(cs[0])}, c₂ = ${tup(cs[1])}. Find the change-of-coordinates matrix P<sub>C←B</sub>. Enter its entries row by row.</p>`, kind:'list', answer: ansL(P.flat()),
    hint:'Columns of P_{C←B} are [b₁]_C and [b₂]_C: row reduce [c₁ c₂ | b₁ b₂] to [I | P_{C←B}].',
    solution:`<p>[c₁ c₂ | b₁ b₂] = ${mat(C.map((row,i)=>row.concat(B[i])),2)} ~ [I | P] with P<sub>C←B</sub> = ${mat(P)}. (So P<sub>C←B</sub> = C⁻¹B; the trap is B⁻¹C, which is P<sub>B←C</sub>.)</p>`, _d:{B,C} };
}),
mk('54-6-convert-coords','54-6',3,r=>{
  const P = [rvec(r,2,-4,4), rvec(r,2,-4,4)]; const dP = det(P); need(!dP.isZero() && Math.abs(dP.n)<=3);
  const dir = r.bool(); // true: given [x]_B find [x]_C ; false: given [x]_C find [x]_B
  let given, out;
  if(dir){ given = rvec(r,2,-4,4); need(given.some(x=>x)); out = fmv(P, given); }
  else { const xb = rvec(r,2,-4,4); need(xb.some(x=>x)); given = imv(P,xb); out = xb.map(F.of); }
  const eq = k => lin([P[0][k],P[1][k]],['c₁','c₂']);
  return { prompt:`<p>In a vector space V, bases B = {b₁, b₂} and C = {c₁, c₂} satisfy b₁ = ${eq(0)} and b₂ = ${eq(1)}. ${dir?`If [x]_B = ${tup(given)}, find [x]_C.`:`If [x]_C = ${tup(given)}, find [x]_B.`}</p>`, kind:'list', answer: ansL(out),
    hint:'P_{C←B} has columns [b₁]_C, [b₂]_C (the coefficients above, written as COLUMNS). [x]_C = P_{C←B}[x]_B; going back uses its inverse.',
    solution:`<p>P<sub>C←B</sub> = ${mat(P)} (columns = coefficient vectors; writing them as rows is the classic trap). ${dir?`[x]_C = P<sub>C←B</sub>[x]_B = ${tup(out)}.`:`[x]_B = (P<sub>C←B</sub>)⁻¹[x]_C; solving ${mat(P)}y = ${tup(given)} gives ${tup(out)}.`}</p>`, _d:{P, given, dir} };
}),
mk('54-6-tf','54-6',4,r=>{
  const st = r.pick(['indep','dep','spanbasis','Rm','Pn','Mmn','plane','rankNul']);
  const n = r.int(2,6); let text, truth, why; const d = {st};
  if(st==='indep'){ const k = r.pick([n,n-1,n+1].filter(x=>x>=1)); d.k=k; d.n=n; text=`Any linearly independent set of ${k} vectors in ℝ${sup(n)} is a basis of ℝ${sup(n)}.`; truth = k===n; why = truth?'Basis Theorem: in an n-dimensional space, n independent vectors automatically span.':(k<n?`${k} vectors cannot span an ${n}-dimensional space.`:`${k} > ${n} vectors in ℝ${sup(n)} cannot be independent, so the hypothesis never holds — but if read as "such a set is a basis", it's vacuous; we follow Lay: the statement is false because such sets don't exist / don't span.`); if(k>n){ text=`Some set of ${k} vectors in ℝ${sup(n)} is linearly independent.`; truth=false; why=`Any set of more than ${n} vectors in ℝ${sup(n)} is linearly dependent.`; } }
  else if(st==='dep'){ const k = r.int(Math.max(1,n-2), n+2); d.k=k; d.n=n; text=`If dim V = ${n}, then every set of ${k} vectors in V is linearly dependent.`; truth = k>n; why = truth?`More than dim V = ${n} vectors are always dependent.`:`A basis of V contains ${n} independent vectors, and any ${k} ≤ ${n} of them are independent.`; }
  else if(st==='spanbasis'){ const k = r.pick([n,n+1,n+2]); d.k=k; d.n=n; text=`If dim V = ${n}, then any set of ${k} vectors that spans V is a basis of V.`; truth = k===n; why = truth?'Basis Theorem: n vectors spanning an n-dimensional space are a basis.':`${k} > ${n} vectors in V are dependent, so they cannot be a basis.`; }
  else if(st==='Rm'){ const m = r.int(1,n-1); d.m=m; d.n=n; text=`ℝ${sup(m)} is a subspace of ℝ${sup(n)}.`; truth=false; why=`ℝ${sup(m)} is not even a subset of ℝ${sup(n)} (its vectors have ${m} entries, not ${n}); it is only isomorphic to a subspace.`; }
  else if(st==='Pn'){ const k = r.pick([n,n+1]); d.k=k; d.n=n; text=`dim ℙ${sub(n)} = ${k}.`; truth = k===n+1; why=`The standard basis {1, t, …, t${sup(n)}} has ${n+1} elements.`; }
  else if(st==='Mmn'){ const m = r.int(2,4), q = r.int(2,4); const k = r.pick([m*q, m+q, m*q-1]); d.k=k; d.m=m; d.q=q; text=`The vector space of all ${m}×${q} matrices has dimension ${k}.`; truth = k===m*q; why=`The ${m*q} matrices with a single 1 form a basis.`; }
  else if(st==='plane'){ const a=rnz(r,-4,4), b=r.int(-4,4), c=r.int(-4,4); const k = r.int(1,3); d.k=k; text=`The subspace {(x,y,z) : ${lin([a,b,c],['x','y','z'])} = 0} of ℝ³ has dimension ${k}.`; truth = k===2; why='It is Nul of the 1×3 matrix ['+[a,b,c].map(fs).join(' ')+'], rank 1, so dim = 3 − 1 = 2.'; }
  else { const m = r.int(3,7), q = r.int(3,8), rk = r.int(1,Math.min(m,q)); const k = r.pick([q-rk, m-rk, rk]); d.m=m; d.q=q; d.rk=rk; d.k=k; text=`If A is ${m}×${q} with rank ${rk}, then dim Nul A = ${k}.`; truth = k===q-rk; why=`Rank theorem: dim Nul A = (#columns) − rank = ${q} − ${rk} = ${q-rk}.`; }
  return { prompt:`<p>True or false: ${text}</p>`, kind:'tf', answer: truth, hint:'Use dimension counting: Basis Theorem, "more than dim V vectors are dependent", "fewer can\'t span", rank + nullity = n.',
    solution:`<p>${truth?'TRUE':'FALSE'}. ${why}</p>`, _d:d };
}),
];

// ================================================================ 54-7  Lay 5.1–5.3
function diagMat(r, n, opts){ // A = P D P^{-1}, integer, P unimodular
  opts = opts||{};
  const P = randUnimod(r, n, opts.pmax||3);
  let D = opts.D || (()=>{ const vals = opts.vals || [-3,-2,-1,0,1,2,3,4]; return r.sample(vals, n); })();
  const J = eyeI(n).map((row,i)=>row.map((x,j)=>i===j?D[i]:0));
  if(opts.jordan){ J[0][1] = 1; }
  const Pi = inv(P).map(x=>x.map(y=>y.n));
  const A = imul(imul(P,J),Pi);
  need(maxAbs(A) <= (opts.amax||12));
  return {A, P, D, J, Pi};
}
function charPoly3(A){ // det(λI − A) = λ³ + a λ² + b λ + c
  const tr = A[0][0]+A[1][1]+A[2][2];
  const m2 = (A[0][0]*A[1][1]-A[0][1]*A[1][0]) + (A[0][0]*A[2][2]-A[0][2]*A[2][0]) + (A[1][1]*A[2][2]-A[1][2]*A[2][1]);
  const dt = det(A).n;
  return [-tr, m2, -dt];
}
G['54-7'] = [
mk('54-7-eigval-of-vec','54-7',0,r=>{
  const {A,P,D} = diagMat(r,3); const k = r.int(0,2); const s = rnz(r,-2,2); const v = P.map(row=>row[k]*s);
  return { prompt:`<p>Let A = ${mat(A)} and v = ${tup(v)}. Given that v is an eigenvector of A, find its eigenvalue.</p>`, kind:'num', answer: D[k],
    hint:'Compute Av and compare it to v entrywise: Av = λv.', solution:`<p>Av = ${tup(imv(A,v))} = ${fs(D[k])}·${tup(v)}, so λ = ${fs(D[k])}.</p>`, _d:{A,v} };
}),
mk('54-7-is-eigenvalue','54-7',0,r=>{
  const {A,D} = diagMat(r,3); const yes = r.bool(); let lam;
  if(yes) lam = r.pick(D); else { const diag = [A[0][0],A[1][1],A[2][2]].filter(x=>!D.includes(x)); const cands = diag.length? diag : [-4,-3,-2,-1,0,1,2,3,4,5].filter(x=>!D.includes(x)); lam = r.pick(cands); }
  const M = A.map((row,i)=>row.map((x,j)=>x-(i===j?lam:0))); const dM = det(M);
  return { prompt:`<p>Let A = ${mat(A)}. True or false: λ = ${fs(lam)} is an eigenvalue of A.</p>`, kind:'tf', answer: dM.isZero(),
    hint:'λ is an eigenvalue ⇔ (A − λI)x = 0 has a nontrivial solution ⇔ A − λI is singular. Diagonal entries of a non-triangular A are NOT eigenvalues in general.',
    solution:`<p>A − ${fsp(lam)}I = ${mat(M)}, det = ${fs(dM)}. ${dM.isZero()?'Singular ⇒ nontrivial null space ⇒ λ = '+fs(lam)+' IS an eigenvalue.':'Invertible ⇒ only the trivial solution ⇒ NOT an eigenvalue.'} (The eigenvalues are ${D.slice().sort((a,b)=>a-b).map(fs).join(', ')}.)</p>`, _d:{A,lam} };
}),
mk('54-7-charpoly','54-7',1,r=>{
  let A; if(r.bool()) A = diagMat(r,3).A; else { A = Array.from({length:3},()=>rvec(r,3,-3,3)); }
  need(A.flat().filter(x=>x===0).length<=3);
  const [a,b,c] = charPoly3(A);
  return { prompt:`<p>Find the characteristic polynomial of A = ${mat(A)} in the form det(λI − A) = λ³ + aλ² + bλ + c. Enter a, b, c.</p>`, kind:'list', answer:[a,b,c],
    hint:'Expand det(λI − A) by cofactors. Checks: a = −trace A, c = −det A, b = sum of the principal 2×2 minors.',
    solution:`<p>det(λI − A) = λ³ ${a<0?'−':'+'} ${Math.abs(a)}λ² ${b<0?'−':'+'} ${Math.abs(b)}λ ${c<0?'−':'+'} ${Math.abs(c)}. Checks: trace A = ${-a} ⇒ a = ${a}; sum of principal 2×2 minors = ${b}; det A = ${-c} ⇒ c = ${c}.</p>`, _d:{A} };
}),
mk('54-7-eig-triangular','54-7',1,r=>{
  const B = diagMat(r,2,{amax:8}); need(B.A[0][1]!==0 && B.A[1][0]!==0);
  const second = r.bool(); let Dm, ev2;
  if(second){ const B2 = diagMat(r,2,{amax:8}); Dm = B2.A; ev2 = B2.D; } else { const p=r.int(-3,4), q=r.int(-3,4); Dm = [[p, r.int(-4,4)],[0,q]]; ev2=[p,q]; }
  const X = [rvec(r,2,-4,4), rvec(r,2,-4,4)];
  const A = [B.A[0].concat(X[0]), B.A[1].concat(X[1]), [0,0].concat(Dm[0]), [0,0].concat(Dm[1])];
  const ev = B.D.concat(ev2);
  return { prompt:`<p>Find all eigenvalues of the block upper-triangular matrix</p>${mat(A)}<p>Enter them with multiplicity, comma-separated.</p>`, kind:'list', unordered:true, answer: ev,
    hint:'det(A − λI) = det(B − λI)·det(D − λI) for block-triangular [B X; 0 D]. The diagonal entries of a NON-triangular 2×2 block are not its eigenvalues.',
    solution:`<p>Top-left block ${mat(B.A)}: λ² − ${fsp(B.A[0][0]+B.A[1][1])}λ + ${fsp(B.A[0][0]*B.A[1][1]-B.A[0][1]*B.A[1][0])} = 0 ⇒ λ = ${B.D.map(fs).join(', ')}. Bottom-right block ${mat(Dm)} ⇒ λ = ${ev2.map(fs).join(', ')}. All eigenvalues: ${ev.map(fs).join(', ')}.</p>`, _d:{A} };
}),
mk('54-7-multiplicity','54-7',2,r=>{
  const g = r.pick([1,2,3]); const [l,m] = r.sample([-3,-2,-1,1,2,3,4],2);
  const P = randUnimod(r,4,2); const J = eyeI(4).map((row,i)=>row.map((x,j)=>i===j?(i<3?l:m):0)); if(g<=2) J[0][1]=1; if(g===1) J[1][2]=1;
  const A = imul(imul(P,J), inv(P).map(x=>x.map(y=>y.n))); need(maxAbs(A)<=20);
  const S = A.map((row,i)=>row.map((x,j)=>x-(i===j?l:0)));
  return { prompt:`<p>A = ${mat(A)} has characteristic polynomial (λ − ${fsp(l)})³(λ − ${fsp(m)}). What is the <b>geometric</b> multiplicity of λ = ${fs(l)} (the dimension of its eigenspace)?</p>`, kind:'num', answer:g,
    hint:'dim Nul(A − λI) = 4 − rank(A − λI). It can be smaller than the algebraic multiplicity (3).',
    solution:`<p>A − ${fsp(l)}I = ${mat(S)} row reduces to ${mat(rref(S).R)}, which has rank ${4-g}. So the eigenspace has dimension 4 − ${4-g} = ${g}. ${g<3?'Geometric ('+g+') < algebraic (3) ⇒ A is NOT diagonalizable.':'Geometric = algebraic = 3 (and 1 for λ = '+fs(m)+') ⇒ A is diagonalizable.'}</p>`, _d:{A,l} };
}, {classes:[1,2,3], of:q=>q.answer}),
mk('54-7-eigenspace-basis','54-7',2,r=>{
  const [l,m] = r.sample([-3,-2,-1,1,2,3,4],2); const {A} = diagMat(r,3,{D:[l,l,m], amax:14});
  const M = A.map((row,i)=>row.map((x,j)=>x-(i===j?l:0))); const {free, vecs, R} = nullBasis(M); need(free.length===2);
  const k = r.int(0,1);
  return { prompt:`<p>λ = ${fs(l)} is an eigenvalue of A = ${mat(A)}. Find a basis for its eigenspace by the free-variable method (each basis vector has its own free variable = 1, the other = 0). Enter the vector for free variable <b>x${sub(free[k]+1)}</b>.</p>`, kind:'list', answer: ansL(vecs[k]),
    hint:'Row reduce A − λI and write the general solution of (A − λI)x = 0 in parametric vector form.',
    solution:`<p>A − ${fsp(l)}I ~ ${mat(R)}: one pivot, two free variables (geometric multiplicity 2). Eigenspace = Span{${vecs.map(tup).join(', ')}}.</p>`, _d:{A,l,free,fj:free[k]} };
}),
mk('54-7-diagonalizable','54-7',3,r=>{
  const kind = r.pick(['distinct','full','jordan','jordan','tri']); let A;
  if(kind==='distinct') A = diagMat(r,3,{amax:12}).A;
  else if(kind==='full'){ const [l,m] = r.sample([-3,-2,-1,1,2,3],2); A = diagMat(r,3,{D:[l,l,m],amax:14}).A; }
  else if(kind==='jordan'){ const [l,m] = r.sample([-3,-2,-1,1,2,3],2); A = diagMat(r,3,{D:[l,l,m],jordan:true,amax:14}).A; }
  else { const l = r.int(-3,3), m = r.int(-3,3); A = [[l, r.int(-3,3), r.int(-3,3)],[0, r.bool()?l:m, r.int(-3,3)],[0,0,m]]; }
  // decide exactly
  const ev = []; for(let x=-20;x<=20;x++){ const M=A.map((row,i)=>row.map((y,j)=>y-(i===j?x:0))); if(det(M).isZero()) ev.push([x, 3-rank(M)]); }
  const g = ev.reduce((s,e)=>s+e[1],0); const diag = g===3;
  return { prompt:`<p>True or false: A = ${mat(A)} is diagonalizable.</p>`, kind:'tf', answer: diag,
    hint:'Find the eigenvalues; for each, dim Nul(A − λI). Diagonalizable ⇔ the eigenspace dimensions add up to n.',
    solution:`<p>Eigenvalues and eigenspace dimensions: ${ev.map(e=>'λ = '+fs(e[0])+': dim '+e[1]).join('; ')}. Total = ${g} ${diag?'= 3 ⇒ diagonalizable (TRUE).':'< 3 ⇒ not enough independent eigenvectors ⇒ NOT diagonalizable (FALSE).'}</p>`, _d:{A} };
}),
mk('54-7-diagonalize-P','54-7',3,r=>{
  const {A,P,D} = diagMat(r,3); const k = r.int(0,2); const v = P.map(row=>row[k]); const nz = [0,1,2].filter(i=>v[i]!==0); const j = r.pick(nz);
  const w = v.map(x=>fr(x, v[j]));
  return { prompt:`<p>A = ${mat(A)} has eigenvalues ${D.slice().sort((a,b)=>a-b).map(fs).join(', ')}. To diagonalize A = PDP⁻¹, find the column of P belonging to λ = ${fs(D[k])}, scaled so that its entry ${j+1} equals 1.</p>`, kind:'list', answer: ansL(w),
    hint:'Solve (A − λI)x = 0; the eigenspace is a line, then rescale.', solution:`<p>Row reducing A − ${fsp(D[k])}I gives a 1-dimensional null space spanned by ${tup(v)}; scaling so entry ${j+1} is 1: ${tup(w)}. With P = [eigenvectors] and D = diag(eigenvalues in the same order), A = PDP⁻¹.</p>`, _d:{A, lam:D[k], j} };
}),
mk('54-7-power','54-7',4,r=>{
  const n = r.int(2,3); const {A,P,D,Pi} = diagMat(r,n,{vals:[-2,-1,0,1,2,3], pmax:3, amax:10}); const k = r.int(4,9);
  need(!(D.every(x=>Math.abs(x)<=1)));
  const Dk = D.map(x=>Math.pow(x,k)); const Ak = imul(imul(P, eyeI(n).map((row,i)=>row.map((x,j)=>i===j?Dk[i]:0))), Pi);
  need(maxAbs(Ak) < 1e12); const i = r.int(0,n-1), j = r.int(0,n-1);
  return { prompt:`<p>A = ${mat(A)} satisfies A = PDP⁻¹ with P = ${mat(P)}, D = ${mat(eyeI(n).map((row,a)=>row.map((x,b)=>a===b?D[a]:0)))}. Compute the (${i+1}, ${j+1}) entry of A${sup(k)}.</p>`, kind:'num', answer: Ak[i][j],
    hint:'Aᵏ = PDᵏP⁻¹, and Dᵏ just raises the diagonal entries to the k-th power.',
    solution:`<p>P⁻¹ = ${mat(Pi)}, D${sup(k)} = diag(${Dk.map(fs).join(', ')}). A${sup(k)} = PD${sup(k)}P⁻¹ = ${mat(Ak)}, so the (${i+1},${j+1}) entry is ${fs(Ak[i][j])}.</p>`, _d:{A,k,i,j} };
}),
mk('54-7-similar-tf','54-7',5,r=>{
  const kind = r.pick(['conj','conj','jordan','trace','charsame']);
  let A, B, truth, why;
  const [l,m] = r.sample([-2,-1,1,2,3],2);
  if(kind==='conj'){ A = [rvec(r,2,-3,3), rvec(r,2,-3,3)]; const Q = randUnimod(r,2,3); const Qi = inv(Q).map(x=>x.map(y=>y.n)); B = imul(imul(Q,A),Qi); truth=true; why=`B = QAQ⁻¹ with Q = ${mat(Q)}, so they are similar by definition.`; }
  else if(kind==='jordan'){ A = diagMat(r,2,{D:[l,l],jordan:true,amax:9}).A; B = [[l,0],[0,l]]; truth=false; why=`Both have eigenvalue ${fs(l)} twice (same characteristic polynomial), but B = ${fs(l)}I is only similar to itself (QBQ⁻¹ = B for every Q), and A ≠ B. Equal characteristic polynomials do not imply similarity.`; }
  else if(kind==='trace'){ A = diagMat(r,2,{D:[l,m],amax:9}).A; B = diagMat(r,2,{D:[l,m+1],amax:9}).A; need(m+1!==l); truth=false; why=`trace A = ${A[0][0]+A[1][1]} ≠ trace B = ${B[0][0]+B[1][1]}; similar matrices share trace (and determinant, eigenvalues).`; }
  else { A = diagMat(r,2,{D:[l,m],amax:9}).A; B = diagMat(r,2,{D:[m,l],amax:9}).A; truth=true; why=`Both have distinct eigenvalues ${fs(l)}, ${fs(m)}, so both are similar to diag(${fs(l)}, ${fs(m)}), hence to each other.`; }
  need(!(A[0][0]===B[0][0]&&A[0][1]===B[0][1]&&A[1][0]===B[1][0]&&A[1][1]===B[1][1]));
  return { prompt:`<p>True or false: A = ${mat(A)} and B = ${mat(B)} are similar.</p>`, kind:'tf', answer: truth,
    hint:'Similar ⇒ same characteristic polynomial (trace, det, eigenvalues). The converse fails; with distinct eigenvalues both are similar to the same diagonal matrix.',
    solution:`<p>${truth?'TRUE':'FALSE'}. ${why}</p>`, _d:{A,B} };
}),
];

// ================================================================ 54-8  Lay 5.4–5.5
// polynomial helpers (coefficient arrays, low degree first)
const pAdd = (a,b)=>{ const n=Math.max(a.length,b.length); return Array.from({length:n},(_,i)=>(a[i]||0)+(b[i]||0)); };
const pMul = (a,b)=>{ const o=Array(a.length+b.length-1).fill(0); a.forEach((x,i)=>b.forEach((y,j)=>{ o[i+j]+=x*y; })); return o; };
const pDer = a => a.slice(1).map((x,i)=>x*(i+1));
const pPad = (a,n)=>Array.from({length:n},(_,i)=>a[i]||0);
G['54-8'] = [
mk('54-8-deriv-matrix','54-8',0,r=>{
  const kind = r.pick(['dp','pcp','tap','tp','shift']); const a = rnz(r,-3,3), c = rnz(r,-3,3);
  let dom, cod, desc, f;
  if(kind==='dp'){ dom=3; cod=2; desc=`T: ℙ₃ → ℙ₂, T(p) = p′ ${c<0?'−':'+'} ${Math.abs(c)}p″`; f=p=>pAdd(pDer(p), pDer(pDer(p)).map(x=>x*c)); }
  else if(kind==='pcp'){ dom=2; cod=2; desc=`T: ℙ₂ → ℙ₂, T(p) = p′ ${c<0?'−':'+'} ${Math.abs(c)}p`; f=p=>pAdd(pDer(p), p.map(x=>x*c)); }
  else if(kind==='tap'){ dom=2; cod=2; desc=`T: ℙ₂ → ℙ₂, T(p) = (t ${a<0?'−':'+'} ${Math.abs(a)})p′(t)`; f=p=>pMul([a,1], pDer(p)); }
  else if(kind==='tp'){ dom=2; cod=3; desc=`T: ℙ₂ → ℙ₃, T(p) = (t ${a<0?'−':'+'} ${Math.abs(a)})p(t)`; f=p=>pMul([a,1], p); }
  else { dom=2; cod=2; desc=`T: ℙ₂ → ℙ₂, T(p) = p(t ${a<0?'−':'+'} ${Math.abs(a)})`; f=p=>{ let o=[0]; let pw=[1]; for(let i=0;i<p.length;i++){ o=pAdd(o, pw.map(x=>x*p[i])); pw=pMul(pw,[a,1]); } return o; }; }
  const cols = Array.from({length:dom+1},(_,j)=>pPad(f(eyeI(dom+1)[j]), cod+1));
  const M = T_(cols);
  return { prompt:`<p>Let ${desc}. Find the matrix of T relative to the standard bases {1, t, …} of the domain and codomain. Enter it row by row (${cod+1}×${dom+1}).</p>`, kind:'list', answer: M.flat(),
    hint:'Column j of the matrix is the coordinate vector of T(tʲ) in the codomain basis.',
    solution:`<p>${cols.map((cl,j)=>'T('+(j===0?'1':j===1?'t':'t'+sup(j))+') = '+poly(cl)+' → '+tup(cl)).join('; ')}. These are the columns: ${mat(M)}</p>`, _d:{kind,a,c,dom,cod} };
}),
mk('54-8-T-BC','54-8',0,r=>{
  const M = [rvec(r,3,-4,4), rvec(r,3,-4,4)]; need(M.flat().filter(x=>x).length>=4); const x = rvec(r,3,-3,3); need(x.filter(y=>y).length>=2);
  const y = imv(M,x); const T = j => lin([M[0][j],M[1][j]],['c₁','c₂']);
  return { prompt:`<p>Let B = {b₁, b₂, b₃} be a basis of V and C = {c₁, c₂} a basis of W. A linear T: V → W satisfies T(b₁) = ${T(0)}, T(b₂) = ${T(1)}, T(b₃) = ${T(2)}. For x = ${lin(x,['b₁','b₂','b₃'])}, find [T(x)]_C.</p>`, kind:'list', answer:y,
    hint:'The matrix of T relative to B and C has columns [T(bⱼ)]_C; then [T(x)]_C = M[x]_B.',
    solution:`<p>M = [[T(b₁)]_C [T(b₂)]_C [T(b₃)]_C] = ${mat(M)} (coefficients go in COLUMNS). [x]_B = ${tup(x)}, so [T(x)]_C = M[x]_B = ${tup(y)}.</p>`, _d:{M,x} };
}),
mk('54-8-B-matrix','54-8',1,r=>{
  const n = r.int(2,3); const P = randUnimod(r,n,3); const A = Array.from({length:n},()=>rvec(r,n,-3,3)); const Pi = inv(P);
  const Mb = fmul(fmul(Pi,A),P); need(maxAbs(Mb)<=20); const bs = T_(P);
  return { prompt:`<p>Let T(x) = Ax with A = ${mat(A)}, and let B = {${bs.map(tup).join(', ')}}. Find the B-matrix [T]_B. Enter it row by row.</p>`, kind:'list', answer: ansL(Mb.flat()),
    hint:'[T]_B = P⁻¹AP where P = [b₁ … bₙ]; equivalently column j is [A bⱼ]_B.',
    solution:`<p>P = ${mat(P)}, P⁻¹ = ${mat(Pi)}. [T]_B = P⁻¹AP = ${mat(Mb)}. (Check: AP = P[T]_B.)</p>`, _d:{A,P} };
}),
mk('54-8-B-to-standard','54-8',1,r=>{
  const eig = r.bool(); const P = randUnimod(r,2,3); const Pi = inv(P).map(x=>x.map(y=>y.n));
  const Mb = eig ? (()=>{ const [l,m] = r.sample([-3,-2,-1,1,2,3,4],2); return [[l,0],[0,m]]; })() : [rvec(r,2,-3,3), rvec(r,2,-3,3)];
  const A = imul(imul(P,Mb),Pi); need(maxAbs(A)<=25); const bs = T_(P);
  return { prompt:`<p>A linear map T: ℝ² → ℝ² has matrix [T]_B = ${mat(Mb)} relative to the basis B = {${bs.map(tup).join(', ')}}. Find the standard matrix A of T (row by row).</p>`, kind:'list', answer: A.flat(),
    hint:'[T]_B = P⁻¹AP, so A = P[T]_B P⁻¹ with P = [b₁ b₂].',
    solution:`<p>A = P[T]_B P⁻¹ with P = ${mat(P)}, P⁻¹ = ${mat(Pi)}: A = ${mat(A)}.${eig?' Since [T]_B is diagonal, b₁ and b₂ are eigenvectors of A — this is exactly a diagonalization A = PDP⁻¹.':''}</p>`, _d:{Mb,P} };
}),
mk('54-8-complex-eigvals','54-8',2,r=>{
  const a = r.int(-4,4), b = rnz(r,1,4); const P = randUnimod(r,2,3); const Pi = inv(P).map(x=>x.map(y=>y.n));
  const A = imul(imul(P,[[a,-b],[b,a]]),Pi); need(maxAbs(A)<=15 && A[0][1]!==0);
  const tr = 2*a, dt = a*a+b*b;
  return { prompt:`<p>Find the complex eigenvalues λ = a ± bi of A = ${mat(A)}. Enter a and b (with b > 0).</p>`, kind:'list', answer:[a,b],
    hint:'λ² − (trace)λ + det = 0, then the quadratic formula with a negative discriminant.',
    solution:`<p>trace = ${tr}, det = ${dt}: λ² ${tr<0?'+':'−'} ${Math.abs(tr)}λ + ${dt} = 0 ⇒ λ = (${tr} ± √(${tr*tr} − ${4*dt}))/2 = ${fs(a)} ± ${b===1?'':b}i.</p>`, _d:{A} };
}),
mk('54-8-complex-eigvec','54-8',3,r=>{
  const a = r.int(-4,4), b = rnz(r,1,4); const P = randUnimod(r,2,3); const Pi = inv(P).map(x=>x.map(y=>y.n));
  const A = imul(imul(P,[[a,-b],[b,a]]),Pi); need(maxAbs(A)<=15 && A[0][1]!==0);
  // eigenvalue λ = a − bi; eigenvector v = (x, 1): (A11 − λ)x + A12 = 0 → x = −A12/(A11 − a + bi)
  const p = A[0][0]-a, den = p*p+b*b; const re = fr(-A[0][1]*p, den), im = fr(A[0][1]*b, den);
  return { prompt:`<p>A = ${mat(A)} has eigenvalue λ = ${cxS(a,-b)}. Find the eigenvector of the form v = (x, 1), and enter Re x and Im x. (Then P = [Re v  Im v] gives A = PCP⁻¹ with C = ${mat([[a,-b],[b,a]])}.)</p>`, kind:'list', answer: ansL([re,im]),
    hint:'Use the first row of (A − λI)v = 0: (a₁₁ − λ)x + a₁₂·1 = 0, then rationalize the denominator.',
    solution:`<p>(${fs(A[0][0])} − (${cxS(a,-b)}))x + ${fsp(A[0][1])} = 0 ⇒ x = ${fs(-A[0][1])}/(${cxS(p,b)}) = ${fs(-A[0][1])}(${cxS(p,-b)})/${den} = ${fs(re)} + ${fsp(im)}i. So v = (${fs(re)} + ${fsp(im)}i, 1), P = [Re v Im v] = ${mat([[re,im],[1,0]])}.</p>`, _d:{A,a,b} };
}),
mk('54-8-rot-scale','54-8',3,r=>{
  const a = r.int(-4,4), b = rnz(r,1,4); const P = randUnimod(r,2,3); const Pi = inv(P).map(x=>x.map(y=>y.n));
  const A = imul(imul(P,[[a,-b],[b,a]]),Pi); need(maxAbs(A)<=15);
  const askR = r.bool(); const rr = Math.sqrt(a*a+b*b), phi = Math.atan2(b,a)*180/Math.PI;
  const rInt = Number.isInteger(rr);
  return { prompt:`<p>A = ${mat(A)} is similar to C = ${mat([['a','−b'],['b','a']])} where λ = a − bi (b > 0) is an eigenvalue of A. C = r·(rotation by φ). ${askR?`Find the scale factor r${rInt?'':' to 3 decimal places'}.`:'Find the rotation angle φ in degrees (0° < φ < 180°), to 3 decimal places.'}</p>`, kind:'num', answer: askR ? (rInt?rr:r6(rr)) : r6(phi),
    hint:'Find a and b from trace = 2a and det = a² + b². Then r = |λ| = √(a² + b²) = √det A, and φ is the argument of a + bi.',
    solution:`<p>trace A = ${2*a} ⇒ a = ${a}; det A = ${a*a+b*b} = a² + b² ⇒ b = ${b}. r = √${a*a+b*b} ${rInt?'= '+rr:'≈ '+rr.toFixed(4)}; φ = atan2(${b}, ${a}) ≈ ${dn(phi.toFixed(4))}°.</p>`, _d:{A, askR} };
}),
mk('54-8-long-run','54-8',4,r=>{
  const s = r.pick([1,2,2,5]); const M = [rvec(r,2,-5,5), rvec(r,2,-5,5)]; const A = M.map(row=>row.map(x=>fr(x,s)));
  const tr = A[0][0].add(A[1][1]), dt = A[0][0].mul(A[1][1]).sub(A[0][1].mul(A[1][0]));
  const disc = tr.mul(tr).sub(dt.mul(4)); need(!dt.isZero());
  let cls;
  if(disc.sign()<0){ cls = dt.eq(1)?'circle': (dt.toNum()<1?'in':'out'); }
  else { const sq = Math.sqrt(disc.toNum()); const l1 = Math.abs((tr.toNum()+sq)/2), l2 = Math.abs((tr.toNum()-sq)/2); const mx = Math.max(l1,l2); need(Math.abs(mx-1)>1e-6 && Math.abs(Math.min(l1,l2)-1)>1e-6); cls = mx<1?'decay':'grow'; }
  const L = { in:'Spirals inward toward 0', out:'Spirals outward (grows without bound)', circle:'Rotates around a closed ellipse (neither grows nor shrinks)', decay:'Tends to 0 without rotating (real eigenvalues)', grow:'Grows without rotating (real eigenvalues, no spiral)' };
  const o = mc(r, L[cls], Object.values(L).filter(x=>x!==L[cls]));
  return { prompt:`<p>Let A = ${mat(A)} and x<sub>k+1</sub> = Ax<sub>k</sub> with a generic nonzero x₀. Describe the long-run behaviour of the points x<sub>k</sub>.</p>`, kind:'mc', ...o,
    hint:'Complex eigenvalues ⇒ rotation; |λ|² = det A decides in/out. Real eigenvalues ⇒ no rotation; compare |λ| with 1.',
    solution:`<p>trace = ${fs(tr)}, det = ${fs(dt)}, discriminant trace² − 4det = ${fs(disc)} ${disc.sign()<0?'< 0 ⇒ complex eigenvalues with |λ|² = det A = '+fs(dt)+' ('+(cls==='circle'?'= 1':cls==='in'?'< 1':'> 1')+')':'≥ 0 ⇒ real eigenvalues, largest |λ| '+(cls==='decay'?'< 1':'> 1')}. Hence: ${L[cls]}.</p>`, _d:{A, cls, label:L[cls]} };
}, {classes:['in','out','circle','decay','grow'], of:q=>q._d.cls}),
];

// ================================================================ 54-9  Lay 6.1–6.3
function pythVec(r){ const q = rpick(r, pythQuads()); return { v: signPerm3(r, q.slice(0,3)), n: q[3] }; }
function orthonormal3(r){ // integer matrix M (3x3) with orthogonal rows of norm 3 (so M/3 is orthogonal)
  const base = [[1,2,2],[2,1,-2],[2,-2,1]];
  const perm = r.shuffle([0,1,2]); const sg = [0,1,2].map(()=>r.bool()?1:-1); const rs = [0,1,2].map(()=>r.bool()?1:-1);
  return r.shuffle(base).map((row,i)=>perm.map((p,j)=>row[p]*sg[j]*rs[i]));
}
function intOrtho4(r){ // three mutually orthogonal integer vectors in R^4, small entries
  for(let t=0;t<400;t++){
    const v1 = rvec(r,4,-2,2); if(v1.filter(x=>x).length<2) continue;
    const v2 = rvec(r,4,-2,2); if(doti(v1,v2)!==0 || v2.filter(x=>x).length<2 || rank([v1,v2])<2) continue;
    const {vecs} = nullBasis([v1,v2]); // 2-dim
    let v3 = vecs[0].map(x=>x); const L = v3.reduce((l,x)=>l*x.d/gcd(l,x.d),1); v3 = v3.map(x=>x.mul(L).n);
    const g = v3.reduce((a,x)=>gcd(a,x),0); v3 = v3.map(x=>x/g);
    if(maxAbs([v3])>4 || v3.filter(x=>x).length<2) continue;
    return [v1,v2,v3];
  }
  throw RETRY;
}
const normSq = v => v.reduce((s,x)=>s.add(F.of(x).mul(F.of(x))),F0);
function projF(y, basis){ let p = y.map(()=>F0); for(const u of basis){ const c = dotF(y,u).div(normSq(u)); p = p.map((x,i)=>x.add(c.mul(u[i]))); } return p; }
function sqrtF(x){ x=F.of(x); const a=Math.round(Math.sqrt(x.n)), b=Math.round(Math.sqrt(x.d)); return (a*a===x.n && b*b===x.d) ? fr(a,b) : null; }
G['54-9'] = [
mk('54-9-cos-angle','54-9',0,r=>{
  const a = pythVec(r), b = pythVec(r); const s1 = a.n<=9 ? rnz(r,1,2) : 1; const u = a.v.map(x=>x*s1); const v = b.v; const nu = a.n*s1, nv = b.n;
  const dp = doti(u,v); need(dp!==0); const c = fr(dp, nu*nv);
  return { prompt:`<p>Let u = ${tup(u)} and v = ${tup(v)}. Find cos θ, where θ is the angle between u and v (exact fraction).</p>`, kind:'num', answer: ans(c),
    hint:'cos θ = (u·v)/(‖u‖‖v‖). These vectors happen to have integer lengths.',
    solution:`<p>u·v = ${dp}; ‖u‖ = √${nu*nu} = ${nu}; ‖v‖ = √${nv*nv} = ${nv}. cos θ = ${dp}/(${nu}·${nv}) = ${fs(c)}${c.sign()<0?' (obtuse angle)':''}.</p>`, _d:{u,v} };
}),
mk('54-9-dist-unit','54-9',0,r=>{
  const w = pythVec(r); const s = w.n<=9 ? rnz(r,1,2) : 1; const wv = w.v.map(x=>x*s), N = w.n*s; const v = rvec(r,3,-5,5); const u = v.map((x,i)=>x+wv[i]);
  const ask = r.bool() ? 'dist' : 'unit'; const k = r.int(0,2);
  const val = ask==='dist' ? F.of(N) : fr(wv[k], N);
  return { prompt:`<p>Let u = ${tup(u)} and v = ${tup(v)}. ${ask==='dist'?'Find dist(u, v).':`Let w be the unit vector in the direction of u − v. Find entry ${k+1} of w.`}</p>`, kind:'num', answer: ans(val),
    hint:'dist(u,v) = ‖u − v‖; the unit vector is (u − v)/‖u − v‖.',
    solution:`<p>u − v = ${tup(wv)}, ‖u − v‖ = √${N*N} = ${N}. ${ask==='dist'?`dist(u,v) = ${N}.`:`w = ${tup(wv.map(x=>fr(x,N)))}, entry ${k+1} = ${fs(val)}.`}</p>`, _d:{u,v,ask,k} };
}),
mk('54-9-complement','54-9',1,r=>{
  const {A} = randRank(r,2,4,2,6); const {free, vecs, R} = nullBasis(A); const k = r.int(0,1);
  return { prompt:`<p>Let W = Span{w₁, w₂} with w₁ = ${tup(A[0])}, w₂ = ${tup(A[1])} in ℝ⁴. Find a basis for W⊥ using the free-variable method on the matrix with ROWS w₁, w₂. Enter the basis vector belonging to free variable <b>x${sub(free[k]+1)}</b>.</p>`, kind:'list', answer: ansL(vecs[k]),
    hint:'x ∈ W⊥ ⇔ w₁·x = 0 and w₂·x = 0 ⇔ x ∈ Nul [w₁ᵀ; w₂ᵀ]. (Row A)⊥ = Nul A.',
    solution:`<p>W⊥ = Nul ${mat(A)}. RREF ${mat(R)}; free variables ${free.map(f=>'x'+sub(f+1)).join(', ')}; basis {${vecs.map(tup).join(', ')}} (dim W⊥ = 4 − 2 = 2). Check: each is orthogonal to w₁ and w₂.</p>`, _d:{A, free, fj:free[k]} };
}),
mk('54-9-colperp','54-9',1,r=>{
  const {A} = randRank(r,3,3,2,8); const nT = nullBasis(T_(A)).vecs[0], nA = nullBasis(A).vecs[0];
  const intv = v=>{ const L = v.reduce((l,x)=>l*x.d/gcd(l,x.d),1); return v.map(x=>x.mul(L).n); };
  const zT = intv(nT), zA = intv(nA); need(maxAbs([zT,zA])<=12);
  const inT = v => imv(T_(A),v).every(x=>x===0);
  need(!inT(zA)); const k = rnz(r,-2,2); const z2 = zT.map(x=>x*k);
  const c1 = T_(A)[r.int(0,2)]; need(c1.some(x=>x) && !inT(c1)); const rv = rvec(r,3,-4,4); need(!inT(rv));
  const vs = r.shuffle([zT, z2, zA, c1, rv]); const S = vs.map(tup); need(new Set(S).size===5);
  return { prompt:`<p>Let A = ${mat(A)}. Select <b>all</b> vectors that lie in (Col A)⊥.</p>`, kind:'multi', choices:S, answer: vs.map((v,i)=>inT(v)?i:-1).filter(i=>i>=0),
    hint:'(Col A)⊥ = Nul Aᵀ: test whether Aᵀv = 0 (i.e. v is orthogonal to every COLUMN of A). Nul A is a different subspace.',
    solution:`<p>(Col A)⊥ = Nul Aᵀ = Span{${tup(zT)}}. Vectors passing Aᵀv = 0: ${vs.filter(inT).map(tup).join(', ')}. Trap: ${tup(zA)} spans Nul A = (Row A)⊥, not (Col A)⊥; a column of A is in Col A itself.</p>`, _d:{A, vs} };
}),
mk('54-9-orth-coords','54-9',2,r=>{
  const U = orthoBasis3(r,5); const y = rvec(r,3,-6,6); need(y.filter(x=>x).length>=2);
  const c = U.map(u=>fr(doti(y,u), doti(u,u)));
  return { prompt:`<p>{u₁, u₂, u₃} with u₁ = ${tup(U[0])}, u₂ = ${tup(U[1])}, u₃ = ${tup(U[2])} is an orthogonal basis of ℝ³. Find the coordinates of y = ${tup(y)}: y = c₁u₁ + c₂u₂ + c₃u₃. Enter c₁, c₂, c₃.</p>`, kind:'list', answer: ansL(c),
    hint:'For an orthogonal basis cⱼ = (y·uⱼ)/(uⱼ·uⱼ) — no row reduction needed. (First check the uⱼ really are orthogonal.)',
    solution:`<p>${U.map((u,i)=>'c'+sub(i+1)+' = '+doti(y,u)+'/'+doti(u,u)+' = '+fs(c[i])).join('; ')}.</p>`, _d:{U,y} };
}),
mk('54-9-orth-set-tf','54-9',2,r=>{
  const claim = r.pick(['orthogonal','orthonormal']); let V, truth, why;
  if(claim==='orthogonal'){ const U = orthoBasis3(r,5); const pert = r.bool(); V = U.map(v=>v.map(F.of)); if(pert){ const i=r.int(0,2), j=r.int(0,2); V[i][j]=V[i][j].add(rnz(r,-1,1)); }
    const bad = []; for(let a=0;a<3;a++) for(let b=a+1;b<3;b++) if(!dotF(V[a],V[b]).isZero()) bad.push([a,b]);
    truth = bad.length===0; why = truth?`u₁·u₂ = ${fs(dotF(V[0],V[1]))}, u₁·u₃ = ${fs(dotF(V[0],V[2]))}, u₂·u₃ = ${fs(dotF(V[1],V[2]))}: all three pairwise dot products are 0.`:`u${sub(bad[0][0]+1)}·u${sub(bad[0][1]+1)} = ${fs(dotF(V[bad[0][0]],V[bad[0][1]]))} ≠ 0.`; }
  else { const M = orthonormal3(r); const k = r.int(2,3); const W = M.slice(0,k); const unscale = r.bool(); const ui = r.int(0,k-1);
    V = W.map((v,i)=>v.map(x=>(unscale&&i===ui)?F.of(x):fr(x,3))); truth = !unscale; why = truth?`pairwise dot products are 0 (e.g. u₁·u₂ = ${fs(dotF(V[0],V[1]))}) and each vector has length 1: ‖u₁‖² = ${fs(dotF(V[0],V[0]))}, ‖u₂‖² = ${fs(dotF(V[1],V[1]))}.`:`the set is orthogonal (u₁·u₂ = ${fs(dotF(V[0],V[1]))}), but ‖u${sub(ui+1)}‖² = ${fs(dotF(V[ui],V[ui]))}, so it has length 3, not 1.`; }
  const vf = V.map(v=>v.map(x=>x.toNum()));
  return { prompt:`<p>True or false: the set {${V.map(tup).join(', ')}} is ${claim}.</p>`, kind:'tf', answer: truth,
    hint:'Orthogonal: every pair has dot product 0. Orthonormal: additionally every vector has length 1.', solution:`<p>${truth?'TRUE':'FALSE'}: ${why}</p>`, _d:{V:vf, claim} };
}),
mk('54-9-proj-line','54-9',3,r=>{
  const n = r.int(2,3); const u = rvec(r,n,-4,4), y = rvec(r,n,-6,6); need(u.filter(x=>x).length>=2 && rank([u,y])===2);
  const c = fr(doti(y,u), doti(u,u)); need(!c.isZero()); const p = u.map(x=>c.mul(x));
  return { prompt:`<p>Find the orthogonal projection of y = ${tup(y)} onto the line L = Span{u}, u = ${tup(u)}.</p>`, kind:'list', answer: ansL(p),
    hint:'ŷ = (y·u)/(u·u) · u.', solution:`<p>y·u = ${doti(y,u)}, u·u = ${doti(u,u)}; ŷ = ${fs(c)}·${tup(u)} = ${tup(p)}. Check: y − ŷ = ${tup(y.map((x,i)=>F.of(x).sub(p[i])))} is orthogonal to u.</p>`, _d:{y,u} };
}),
mk('54-9-proj-subspace','54-9',3,r=>{
  const n = r.int(3,4); let u1, u2;
  if(n===3){ const U = orthoBasis3(r,5); [u1,u2] = [U[0],U[1]]; } else { const V = intOrtho4(r); [u1,u2] = [V[0],V[1]]; }
  const y = rvec(r,n,-6,6); const trap = r.bool(); const k = rnz(r,-2,2);
  const b2 = trap ? u2.map((x,i)=>x+k*u1[i]) : u2;
  const p = projF(y,[u1,u2]);
  return { prompt:`<p>Let W = Span{${tup(u1)}, ${tup(b2)}} and y = ${tup(y)}. Find the orthogonal projection ŷ = proj<sub>W</sub> y.</p>`, kind:'list', answer: ansL(p),
    hint:'The projection formula Σ (y·uᵢ)/(uᵢ·uᵢ) uᵢ needs an ORTHOGONAL basis. Check first; if not orthogonal, replace the second vector by its component orthogonal to the first (subtract its projection onto the first).',
    solution:`<p>${trap?`The given spanning vectors are NOT orthogonal (dot product ${doti(u1,b2)}). Replace the second by its component orthogonal to the first: ${tup(b2)} − (${doti(b2,u1)}/${doti(u1,u1)})${tup(u1)} = ${tup(u2)}. `:'The two vectors are orthogonal. '}ŷ = (${doti(y,u1)}/${doti(u1,u1)})${tup(u1)} + (${doti(y,u2)}/${doti(u2,u2)})${tup(u2)} = ${tup(p)}.</p>`, _d:{y, basis:[u1,b2]} };
}),
mk('54-9-distance','54-9',4,r=>{
  const U = orthoBasis3(r,5); const y = rvec(r,3,-6,6); const p = projF(y,[U[0],U[1]]); const z = y.map((x,i)=>F.of(x).sub(p[i])); const d2 = normSq(z); need(!d2.isZero());
  const s = sqrtF(d2); const dval = s ? ans(s) : r6(Math.sqrt(d2.toNum()));
  return { prompt:`<p>Find the distance from y = ${tup(y)} to the plane W = Span{${tup(U[0])}, ${tup(U[1])}}${s?'':' (to 3 decimal places)'}.</p>`, kind:'num', answer: dval,
    hint:'Distance = ‖y − ŷ‖ where ŷ = proj_W y (the spanning vectors are orthogonal). Alternatively project y onto the normal direction.',
    solution:`<p>ŷ = ${tup(p)}, z = y − ŷ = ${tup(z)}, ‖z‖² = ${fs(d2)}, distance = ${s?fs(s):'√('+fs(d2)+') ≈ '+Math.sqrt(d2.toNum()).toFixed(4)}.</p>`, _d:{y, W:[U[0],U[1]]} };
}),
mk('54-9-decomp','54-9',4,r=>{
  const n = r.int(3,4); let W; if(n===3){ const U = orthoBasis3(r,5); W = [U[0],U[1]]; } else { const V = intOrtho4(r); W = r.bool()?[V[0],V[1]]:[V[0],V[1],V[2]]; }
  const y = rvec(r,n,-6,6); const p = projF(y,W); const z = y.map((x,i)=>F.of(x).sub(p[i])); need(z.some(x=>!x.isZero()));
  return { prompt:`<p>Let W = Span{${W.map(tup).join(', ')}} (an orthogonal set) and y = ${tup(y)}. Write y = ŷ + z with ŷ ∈ W and z ∈ W⊥. Enter z.</p>`, kind:'list', answer: ansL(z),
    hint:'ŷ = proj_W y using the orthogonal basis, then z = y − ŷ. Check z·wᵢ = 0.',
    solution:`<p>ŷ = ${W.map(u=>'('+doti(y,u)+'/'+doti(u,u)+')'+tup(u)).join(' + ')} = ${tup(p)}; z = y − ŷ = ${tup(z)}. Check: ${W.map((u,i)=>'z·w'+sub(i+1)+' = 0').join(', ')}.</p>`, _d:{y,W} };
}),
mk('54-9-orthonormal-cols','54-9',5,r=>{
  const M = orthonormal3(r); const U = T_(M.slice(0,2)).map(row=>row.map(x=>fr(x,3))); // 3x2
  const ask = r.bool()?'norm':'dot';
  let x, y, val;
  if(ask==='norm'){ const pt = r.pick([[3,4],[6,8],[5,12],[8,6],[4,3],[1,0],[12,5]]); x = [pt[0]*(r.bool()?1:-1), pt[1]*(r.bool()?1:-1)]; val = Math.hypot(x[0],x[1]); }
  else { x = rvec(r,2,-5,5); y = rvec(r,2,-5,5); val = doti(x,y); }
  const Ux = fmv(U,x);
  return { prompt:`<p>U = ${mat(U)} has orthonormal columns. ${ask==='norm'?`For x = ${tup(x)}, find ‖Ux‖.`:`For x = ${tup(x)} and y = ${tup(y)}, find (Ux)·(Uy).`}</p>`, kind:'num', answer: val,
    hint:'UᵀU = I implies ‖Ux‖ = ‖x‖ and (Ux)·(Uy) = x·y — no need to multiply out.',
    solution:`<p>Since UᵀU = I: ${ask==='norm'?`‖Ux‖ = ‖x‖ = √(${x[0]*x[0]} + ${x[1]*x[1]}) = ${val}. (Directly: Ux = ${tup(Ux)}.)`:`(Ux)·(Uy) = xᵀUᵀUy = x·y = ${val}.`}</p>`, _d:{U:U.map(rw=>rw.map(v=>v.toNum())), x, y, ask} };
}),
mk('54-9-tf','54-9',5,r=>{
  const M = orthonormal3(r); const st = r.pick(['UtU','UUt','UUt','rows','rows','inv']); const k = st==='inv' ? 3 : (st==='UUt'||st==='rows') ? r.pick([2,2,3]) : r.pick([2,3]);
  const U = T_(M.slice(0,k)).map(row=>row.map(x=>fr(x,3)));
  const S = { UtU:'UᵀU = I', UUt:'UUᵀ = I', rows:'the rows of U are orthonormal', inv:'U⁻¹ = Uᵀ' };
  const truth = st==='UtU' ? true : k===3;
  const why = { UtU:'orthonormal columns ⇔ UᵀU = I (entries are dot products of columns).', UUt: k===3?'U is square with orthonormal columns (an orthogonal matrix), so Uᵀ = U⁻¹ and UUᵀ = I too.':'U is 3×2: UUᵀ is the 3×3 projection onto Col U, which has rank 2, so it is not I.',
    rows: k===3?'a square matrix with orthonormal columns also has orthonormal rows.':'U is 3×2; three vectors in ℝ² cannot be orthonormal.', inv:'U is square with orthonormal columns, so UᵀU = I gives U⁻¹ = Uᵀ.' }[st];
  return { prompt:`<p>Let U = ${mat(U)}. True or false: ${S[st]}.</p>`, kind:'tf', answer: truth, hint:'Columns orthonormal ⇔ UᵀU = I. UUᵀ = I (and orthonormal rows) needs U to be square.',
    solution:`<p>${truth?'TRUE':'FALSE'}: ${why}</p>`, _d:{U:U.map(rw=>rw.map(v=>v.toNum())), st} };
}),
];

// ================================================================ 54-10  Lay 6.4–6.5, 6.7
// polynomial with Fraction coefficients; inner product via moments m[k] = <1, t^k>
function ipMoments(spec){ const m=[]; for(let k=0;k<=6;k++){ if(spec.pts) m.push(spec.pts.reduce((s,t)=>s.add(F.of(Math.pow(t,k))),F0)); else m.push(fr(Math.pow(spec.b,k+1)-Math.pow(spec.a,k+1), k+1)); } return m; }
function ipPoly(p,q,m){ let s=F0; p.forEach((a,i)=>q.forEach((b,j)=>{ s = s.add(F.of(a).mul(F.of(b)).mul(m[i+j])); })); return s; }
function polyMulF(p,q){ const r=Array(p.length+q.length-1).fill(F0); p.forEach((a,i)=>q.forEach((b,j)=>{ r[i+j]=r[i+j].add(F.of(a).mul(F.of(b))); })); return r; }
function ipWork(p,q,ab){ const pr = polyMulF(p,q); const terms = pr.map((c,k)=>({c,k})).filter(o=>!o.c.isZero());
  const tv = terms.map(o=>o.c.mul(fr(Math.pow(ab[1],o.k+1)-Math.pow(ab[0],o.k+1), o.k+1)));
  const tot = tv.reduce((s,x)=>s.add(x),F0);
  return `the integrand is ${poly(pr)}; integrating term by term with ∫ tᵏ dt = (${ab[1]}<sup>k+1</sup> − (${dn(ab[0])})<sup>k+1</sup>)/(k+1): ${terms.map((o,i)=>fsp(o.c)+'·'+fsp(fr(Math.pow(ab[1],o.k+1)-Math.pow(ab[0],o.k+1), o.k+1))).join(' + ')||'0'} = ${fs(tot)}`; }
function ipDesc(spec){ return spec.pts ? `⟨p, q⟩ = ${spec.pts.map(t=>'p('+fs(t)+')q('+fs(t)+')').join(' + ')}` : `⟨p, q⟩ = ∫${spec.a<0?'₋'+sub(-spec.a):sub(spec.a)}${sup(spec.b)} p(t)q(t) dt`; }
G['54-10'] = [
mk('54-10-gs-Rn','54-10',0,r=>{
  const [v1,v2,v3] = intOrtho4(r); const a = rnz(r,-2,2), b = rnz(r,-2,2), c = r.int(-2,2);
  const x1 = v1, x2 = v2.map((x,i)=>x+a*v1[i]), x3 = v3.map((x,i)=>x+b*v1[i]+c*v2[i]);
  const which = r.bool()?3:2; const out = which===3?v3:v2;
  return { prompt:`<p>Apply Gram–Schmidt to x₁ = ${tup(x1)}, x₂ = ${tup(x2)}, x₃ = ${tup(x3)} (v₁ = x₁, no normalizing). Enter v${sub(which)}.</p>`, kind:'list', answer: out,
    hint:'v₂ = x₂ − (x₂·v₁)/(v₁·v₁) v₁;  v₃ = x₃ − (x₃·v₁)/(v₁·v₁) v₁ − (x₃·v₂)/(v₂·v₂) v₂ (project onto the v\'s, not the x\'s).',
    solution:`<p>v₁ = ${tup(v1)}. v₂ = x₂ − (${doti(x2,v1)}/${doti(v1,v1)})v₁ = ${tup(v2)}. v₃ = x₃ − (${doti(x3,v1)}/${doti(v1,v1)})v₁ − (${doti(x3,v2)}/${doti(v2,v2)})v₂ = ${tup(v3)}. Check: v's pairwise orthogonal.</p>`, _d:{X:[x1,x2,x3], which} };
}),
mk('54-10-gs-poly','54-10',0,r=>{
  const spec = r.bool() ? { pts: r.sample([-3,-2,-1,0,1,2,3],r.int(3,4)).sort((a,b)=>a-b) } : (()=>{ const c = r.int(1,3); return r.bool()?{a:-c,b:c}:{a:0,b:c}; })();
  const m = ipMoments(spec);
  const p0 = [F1], t = [F0,F1], t2 = [F0,F0,F1];
  const c10 = ipPoly(t,p0,m).div(ipPoly(p0,p0,m)); const p1 = [c10.neg(), F1];
  const c20 = ipPoly(t2,p0,m).div(ipPoly(p0,p0,m)), c21 = ipPoly(t2,p1,m).div(ipPoly(p1,p1,m));
  const p2 = [c20.neg().sub(c21.mul(p1[0])), c21.neg(), F1];
  const which = r.int(0,3)===0 ? 1 : 2; const out = which===1?p1:p2;
  return { prompt:`<p>On ℙ₂ use the inner product ${ipDesc(spec)}. Apply Gram–Schmidt to 1, t, t² (no normalizing) to get p₀ = 1, p₁, p₂. Enter the coefficients of p${sub(which)} (constant term first; it is monic).</p>`, kind:'list', answer: ansL(out),
    hint:'p₁ = t − ⟨t,1⟩/⟨1,1⟩·1;  p₂ = t² − ⟨t²,1⟩/⟨1,1⟩·1 − ⟨t²,p₁⟩/⟨p₁,p₁⟩·p₁.',
    solution:`<p>⟨1,1⟩ = ${fs(m[0])}, ⟨t,1⟩ = ${fs(m[1])} ⇒ p₁ = ${poly(p1)}. ⟨t²,1⟩ = ${fs(m[2])}, ⟨t²,p₁⟩ = ${fs(ipPoly(t2,p1,m))}, ⟨p₁,p₁⟩ = ${fs(ipPoly(p1,p1,m))} ⇒ p₂ = ${poly(p2)}.</p>`, _d:{spec, which} };
}),
mk('54-10-qr','54-10',1,r=>{
  const useH = r.bool(); let Qi, s, m, n;
  if(useH){ const H = [[1,1,1,1],[1,-1,1,-1],[1,1,-1,-1],[1,-1,-1,1]]; const cols = r.sample([0,1,2,3], n = r.int(2,3)); const rs = r.shuffle([0,1,2,3]); Qi = rs.map(i=>cols.map(j=>H[i][j])); s = 2; m = 4; }
  else { const M = orthonormal3(r); n = 2; Qi = T_(M.slice(0,2)); s = 3; m = 3; }
  const Rp = Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=> j<i?0 : j===i ? r.int(1,3) : r.int(-2,2)));
  const R = Rp.map(row=>row.map(x=>x*s)); const A = imul(Qi, Rp); // A = (Qi/s)(s Rp)
  const Q = Qi.map(row=>row.map(x=>fr(x,s)));
  return { prompt:`<p>A = ${mat(A)} has QR factorization A = QR with Q = ${mat(Q)} (orthonormal columns). Find R. Enter it row by row (${n}×${n}, including the zeros).</p>`, kind:'list', answer: R.flat(),
    hint:'Since QᵀQ = I, R = QᵀA. R is upper triangular with positive diagonal.',
    solution:`<p>R = QᵀA = ${mat(R)}. (Its diagonal entries are the lengths of the Gram–Schmidt vectors.)</p>`, _d:{A} };
}),
mk('54-10-lsq-normal','54-10',2,r=>{
  const m = r.int(3,4); const A = Array.from({length:m},()=>rvec(r,2,-3,3)); need(rank(A)===2); const b = rvec(r,m,-5,5);
  const AtA = imul(T_(A),A), Atb = imv(T_(A),b); const x = fmv(inv(AtA), Atb);
  need(rank(A.map((row,i)=>row.concat([b[i]])))===3); need(x.every(v=>v.d<=60));
  return { prompt:`<p>Find the least-squares solution x̂ of Ax = b, where A = ${mat(A)}, b = ${col(b)}.</p>`, kind:'list', answer: ansL(x),
    hint:'Solve the normal equations AᵀA x̂ = Aᵀb.',
    solution:`<p>Normal equations AᵀAx̂ = Aᵀb with AᵀA = ${mat(AtA)}, Aᵀb = ${tup(Atb)}. Solve: ${solveWork(AtA,Atb,x,'x̂')}.</p>`, _d:{A,b} };
}),
mk('54-10-lsq-error','54-10',2,r=>{
  const m = r.int(3,4); const A = Array.from({length:m},()=>rvec(r,2,-3,3)); need(rank(A)===2); const b = rvec(r,m,-5,5);
  const AtA = imul(T_(A),A), Atb = imv(T_(A),b); const x = fmv(inv(AtA), Atb); need(x.every(v=>v.d<=60));
  const res = b.map((bi,i)=>F.of(bi).sub(dotF(A[i],x))); const e2 = normSq(res); need(!e2.isZero());
  const s = sqrtF(e2);
  return { prompt:`<p>Find the least-squares error ‖b − Ax̂‖ for A = ${mat(A)}, b = ${col(b)}${s?'':' (to 3 decimal places)'}.</p>`, kind:'num', answer: s?ans(s):r6(Math.sqrt(e2.toNum())),
    hint:'First find x̂ from AᵀAx̂ = Aᵀb, then compute the residual b − Ax̂ and its length.',
    solution:`<p>AᵀA = ${mat(AtA)}, Aᵀb = ${tup(Atb)}; ${solveWork(AtA,Atb,x,'x̂')}. Ax̂ = ${tup(A.map(row=>dotF(row,x)))}, residual = ${tup(res)}, ‖residual‖² = ${fs(e2)} ⇒ error = ${s?fs(s):'√('+fs(e2)+') ≈ '+Math.sqrt(e2.toNum()).toFixed(4)}.</p>`, _d:{A,b} };
}),
mk('54-10-lsq-qr','54-10',2,r=>{
  const M = orthonormal3(r); const Qi = T_(M.slice(0,2)); const Q = Qi.map(row=>row.map(x=>fr(x,3)));
  const R = [[r.int(1,4), r.int(-3,3)],[0, r.int(1,4)]]; const b = rvec(r,3,-6,6);
  const Qtb = fmv(T_(Q), b); const x = fmv(inv(R), Qtb);
  return { prompt:`<p>A = QR with Q = ${mat(Q)} and R = ${mat(R)}. Use the QR factorization to find the least-squares solution of Ax = b, b = ${tup(b)}.</p>`, kind:'list', answer: ansL(x),
    hint:'x̂ solves Rx̂ = Qᵀb (back-substitution); no need to form A or AᵀA.',
    solution:`<p>Qᵀb = ${tup(Qtb)}. Back-substitute R x̂ = Qᵀb: x₂ = ${fs(Qtb[1])}/${R[1][1]} = ${fs(x[1])}, x₁ = (${fs(Qtb[0])} − ${fsp(R[0][1])}·${fsp(x[1])})/${R[0][0]} = ${fs(x[0])}.</p>`, _d:{Q:Q.map(rw=>rw.map(v=>v.toNum())), R, b} };
}),
mk('54-10-best-fit','54-10',3,r=>{
  const quad = r.int(0,2)===0; let xsv, X;
  if(quad){ xsv = r.pick([[-2,-1,0,1,2],[-1,0,1,2],[-2,-1,1,2]]); X = xsv.map(x=>[1,x,x*x]); }
  else { const n = r.int(4,5); xsv = r.sample([-3,-2,-1,0,1,2,3,4],n).sort((a,b)=>a-b); X = xsv.map(x=>[1,x]); }
  const ys = xsv.map(()=>r.int(-5,6));
  const XtX = imul(T_(X),X), Xty = imv(T_(X),ys); const beta = fmv(inv(XtX), Xty); need(beta.every(v=>v.d<=200));
  if(!quad) need(!beta[1].isZero());
  return { prompt:`<p>Find the least-squares ${quad?'parabola y = β₀ + β₁x + β₂x²':'line y = β₀ + β₁x'} for the data points ${xsv.map((x,i)=>'('+fs(x)+', '+fs(ys[i])+')').join(', ')}. Enter ${quad?'β₀, β₁, β₂':'β₀, β₁'}.</p>`, kind:'list', answer: ansL(beta),
    hint:`Design matrix X with rows [1 x${quad?' x²':''}], observation vector y; solve XᵀXβ = Xᵀy.`,
    solution:`<p>X = ${mat(X)}, y = ${tup(ys)}. XᵀX = ${mat(XtX)}, Xᵀy = ${tup(Xty)}. Normal equations XᵀXβ = Xᵀy: ${solveWork(XtX,Xty,beta,'β')}.</p>`, _d:{X, ys} };
}),
mk('54-10-unique','54-10',4,r=>{
  const m = r.int(3,5), n = r.int(2,3); need(m>n); const rk = r.bool()? n : n-1; const {A} = randRank(r,m,n,rk,7); const b = rvec(r,m,-5,5);
  const st = r.pick(['unique','AtA']);
  return { prompt:`<p>Let A = ${mat(A)}, b = ${tup(b)}. True or false: ${st==='unique'?'the equation Ax = b has a unique least-squares solution.':'AᵀA is invertible.'}</p>`, kind:'tf', answer: rk===n,
    hint:'Unique least-squares solution ⇔ columns of A linearly independent ⇔ AᵀA invertible. (It always has at least one.)',
    solution:`<p>RREF(A) = ${mat(rref(A).R)}: rank ${rk} with ${n} columns ⇒ columns are ${rk===n?'independent ⇒ AᵀA invertible ⇒ unique x̂ = (AᵀA)⁻¹Aᵀb. TRUE.':'dependent ⇒ AᵀA singular ⇒ infinitely many least-squares solutions. FALSE.'}</p>`, _d:{A} };
}),
mk('54-10-ip-axioms','54-10',5,r=>{
  const kind = r.pick(['weighted','points']); let text, truth, why, d = {kind};
  if(kind==='weighted'){ const a = r.int(-2,4), b = r.int(-2,4), c = r.int(-3,3); d.G=[[a,c],[c,b]];
    text = `⟨x, y⟩ = ${lin([a,c,c,b],['x₁y₁','x₁y₂','x₂y₁','x₂y₂'])} defines an inner product on ℝ².`; truth = a>0 && a*b-c*c>0;
    why = truth ? `⟨x,x⟩ = xᵀGx with G = [${a} ${c}; ${c} ${b}], a = ${a} > 0 and det G = ${a*b-c*c} > 0, so G is positive definite.` : `positivity fails: G = [${a} ${c}; ${c} ${b}] has ${a<=0?'a₁₁ = '+a+' ≤ 0, e.g. x = (1,0) gives ⟨x,x⟩ = '+a:'det G = '+(a*b-c*c)+' ≤ 0, so some nonzero x has ⟨x,x⟩ ≤ 0'}.`; }
  else { const n = r.int(1,3); const k = r.int(n, n+2); const pts = r.sample([-3,-2,-1,0,1,2,3],k).sort((a,b)=>a-b); d.n=n; d.pts=pts;
    text = `⟨p, q⟩ = ${pts.map(t=>'p('+fs(t)+')q('+fs(t)+')').join(' + ')} defines an inner product on ℙ${sub(n)}.`; truth = k>=n+1;
    why = truth ? `symmetry and linearity are clear; ⟨p,p⟩ = Σp(tᵢ)² ≥ 0 and = 0 only if p has ${k} roots, impossible for a nonzero p of degree ≤ ${n} since ${k} > ${n}.` : `p(t) = ${pts.map(t=>'(t '+(t<0?'+ '+(-t):'− '+t)+')').join('')} is a nonzero polynomial in ℙ${sub(n)} with ⟨p,p⟩ = 0.`; }
  return { prompt:`<p>True or false: ${text}</p>`, kind:'tf', answer: truth, hint:'Check symmetry, linearity, and positivity: ⟨v,v⟩ > 0 for every v ≠ 0 (this is the one that usually fails).',
    solution:`<p>${truth?'TRUE':'FALSE'}: ${why}</p>`, _d:d };
}),
mk('54-10-cab-norm','54-10',5,r=>{
  const ab = r.pick([[0,1],[-1,1],[0,2]]); const spec = {a:ab[0], b:ab[1]}; const m = ipMoments(spec);
  const p = [r.int(-3,3), rnz(r,-3,3)].concat(r.bool()?[r.int(-2,2)]:[]); const q = [rnz(r,-3,3), r.int(-3,3)];
  const ask = r.pick(['norm2','ip','projc']);
  let val, txt, sol;
  if(ask==='norm2'){ val = ipPoly(p,p,m); txt = `‖f‖² for f(t) = ${poly(p)}`; sol = `‖f‖² = ∫ f(t)² dt: ${ipWork(p,p,ab)}.`; }
  else if(ask==='ip'){ val = ipPoly(p,q,m); txt = `⟨f, g⟩ for f(t) = ${poly(p)} and g(t) = ${poly(q)}`; sol = `⟨f,g⟩ = ∫ f(t)g(t) dt: ${ipWork(p,q,ab)}.`; }
  else { val = ipPoly(p,q,m).div(ipPoly(q,q,m)); txt = `the coefficient c in proj<sub>g</sub> f = c·g, for f(t) = ${poly(p)} and g(t) = ${poly(q)}`; sol = `c = ⟨f,g⟩/⟨g,g⟩. ⟨f,g⟩: ${ipWork(p,q,ab)}. ⟨g,g⟩: ${ipWork(q,q,ab)}. So c = ${fs(ipPoly(p,q,m))}/${fsp(ipPoly(q,q,m))} = ${fs(val)}.`; }
  return { prompt:`<p>In C[${ab[0]}, ${ab[1]}] with ⟨f, g⟩ = ∫${ab[0]<0?'₋'+sub(-ab[0]):sub(ab[0])}${sup(ab[1])} f(t)g(t) dt, compute ${txt}.</p>`, kind:'num', answer: ans(val),
    hint:'Multiply out the polynomials and integrate term by term: ∫ tᵏ dt = (b^{k+1} − a^{k+1})/(k+1).', solution:`<p>${sol}</p>`, _d:{ab,p,q,ask} };
}),
];

// ================================================================ 54-11  Lay 7.1, 7.4
function symMat(r, repeated){ // A = aI + b u uᵀ + c w wᵀ, u ⟂ w integer
  for(let t=0;t<200;t++){
    const U = orthoBasis3(r,3); const [u,w,z] = U;
    const a = r.int(-3,3), b = rnz(r,-1,1), c = repeated?0:rnz(r,-1,1);
    const A = [0,1,2].map(i=>[0,1,2].map(j=>(i===j?a:0)+b*u[i]*u[j]+c*w[i]*w[j]));
    const ev = [a+b*doti(u,u), a+c*doti(w,w), a];
    if(maxAbs(A)>12) continue; if(!repeated && new Set(ev).size<3) continue; if(repeated && ev[0]===a) continue;
    if(A.flat().filter(x=>x===0).length>3) continue;
    return {A, U, ev, a, b, c};
  }
  throw RETRY;
}
G['54-11'] = [
mk('54-11-eigvals-sym','54-11',0,r=>{
  const rep = r.bool(); const {A, ev} = symMat(r, rep);
  return { prompt:`<p>The symmetric matrix A = ${mat(A)} is orthogonally diagonalizable. Find its eigenvalues (with multiplicity), comma-separated.</p>`, kind:'list', unordered:true, answer: ev,
    hint:'Find det(A − λI) = 0. Shortcut checks: sum = trace, product = det. If A − λI has rank 1, λ is a double eigenvalue.',
    solution:`<p>Characteristic polynomial roots: ${ev.map(fs).join(', ')} (trace = ${A[0][0]+A[1][1]+A[2][2]} = sum ✓, det = ${fs(det(A))} = product ✓).${rep?' The repeated eigenvalue has a 2-dimensional eigenspace (symmetric matrices are always diagonalizable).':''}</p>`, _d:{A} };
}),
mk('54-11-gs-eigenspace','54-11',0,r=>{
  const {A, a} = symMat(r, true); const M = A.map((row,i)=>row.map((x,j)=>x-(i===j?a:0)));
  const {vecs, free} = nullBasis(M); need(vecs.length===2); let [v1,v2] = vecs; need(!dotF(v1,v2).isZero());
  const c = dotF(v2,v1).div(normSq(v1)); const z = v2.map((x,i)=>x.sub(c.mul(v1[i])));
  return { prompt:`<p>A = ${mat(A)} has the repeated eigenvalue λ = ${fs(a)} with eigenspace basis v₁ = ${tup(v1)}, v₂ = ${tup(v2)}. These are not orthogonal. To orthogonally diagonalize A, apply Gram–Schmidt inside the eigenspace: enter z = v₂ − proj<sub>v₁</sub>v₂.</p>`, kind:'list', answer: ansL(z),
    hint:'z = v₂ − (v₂·v₁)/(v₁·v₁) v₁. z is still an eigenvector for λ (it stays in the eigenspace).',
    solution:`<p>v₂·v₁ = ${fs(dotF(v2,v1))}, v₁·v₁ = ${fs(normSq(v1))}: z = v₂ − (${fs(c)})v₁ = ${tup(z)}. Then normalize v₁, z and the eigenvector of the other eigenvalue to build the orthogonal P.</p>`, _d:{A, a, v1:v1.map(x=>x.toNum()), v2:v2.map(x=>x.toNum())} };
}),
mk('54-11-spectral','54-11',1,r=>{
  const p = rnz(r,-3,3), q = rnz(r,-3,3); const N = p*p+q*q; const l2 = r.int(-4,4); const k = rnz(r,-1,1); const l1 = l2 + k*N;
  const A = [[l2+k*p*p, k*p*q],[k*p*q, l2+k*q*q]]; const big = Math.max(l1,l2);
  const uu = big===l1 ? [p,q] : [-q,p];
  const P = [[fr(uu[0]*uu[0],N), fr(uu[0]*uu[1],N)],[fr(uu[0]*uu[1],N), fr(uu[1]*uu[1],N)]];
  return { prompt:`<p>Write A = ${mat(A)} as A = λ₁u₁u₁ᵀ + λ₂u₂u₂ᵀ (spectral decomposition) with λ₁ > λ₂ and unit eigenvectors u₁, u₂. Enter the projection matrix u₁u₁ᵀ row by row.</p>`, kind:'list', answer: ansL(P.flat()),
    hint:'Find the eigenvalues, a unit eigenvector u₁ for the larger one, then u₁u₁ᵀ (it does not depend on the sign of u₁).',
    solution:`<p>Eigenvalues ${fs(Math.max(l1,l2))} > ${fs(Math.min(l1,l2))}. Eigenvector for λ₁: ${tup(uu)}, length √${N}, so u₁u₁ᵀ = (1/${N})${mat([[uu[0]*uu[0],uu[0]*uu[1]],[uu[0]*uu[1],uu[1]*uu[1]]])} = ${mat(P)}. Check: λ₁u₁u₁ᵀ + λ₂(I − u₁u₁ᵀ) = A.</p>`, _d:{A, l1:big} };
}),
mk('54-11-spectral-entry','54-11',1,r=>{
  const M = orthonormal3(r); const lam = rvec(r,3,-4,5); need(new Set(lam).size>=2); const i = r.int(0,2), j = r.int(0,2);
  const val = [0,1,2].reduce((s,k)=>s.add(fr(lam[k]*M[k][i]*M[k][j], 9)), F0);
  const us = M.map(v=>tup(v.map(x=>fr(x,3))));
  return { prompt:`<p>A symmetric matrix has spectral decomposition A = ${lam.map((l,k)=>fsp(l)+'u'+sub(k+1)+'u'+sub(k+1)+'ᵀ').join(' + ')} with u₁ = ${us[0]}, u₂ = ${us[1]}, u₃ = ${us[2]}. Find the (${i+1}, ${j+1}) entry of A.</p>`, kind:'num', answer: ans(val),
    hint:'The (i,j) entry of uuᵀ is uᵢuⱼ, so aᵢⱼ = Σₖ λₖ (uₖ)ᵢ(uₖ)ⱼ.',
    solution:`<p>a${sub(i+1)}${sub(j+1)} = ${[0,1,2].map(k=>fsp(lam[k])+'·('+fs(fr(M[k][i],3))+')('+fs(fr(M[k][j],3))+')').join(' + ')} = ${fs(val)}.</p>`, _d:{M, lam, i, j} };
}),
mk('54-11-sym-orth','54-11',2,r=>{
  const v1 = rvec(r,3,-3,3); need(v1[2]!==0 && v1.filter(x=>x).length>=2); const a = r.int(-4,4), b = r.int(-4,4); const h = fr(-(v1[0]*a+v1[1]*b), v1[2]); need(!(a===0&&b===0));
  const [l1,l2] = r.sample([-3,-2,-1,1,2,4,5,6],2);
  return { prompt:`<p>A is a 3×3 <b>symmetric</b> matrix with eigenvalues ${fs(l1)} and ${fs(l2)} (and possibly others). v₁ = ${tup(v1)} is an eigenvector for λ = ${fs(l1)}, and v₂ = (${fs(a)}, ${fs(b)}, h) is an eigenvector for λ = ${fs(l2)}. Find h.</p>`, kind:'num', answer: ans(h),
    hint:'For a symmetric matrix, eigenvectors from different eigenspaces are orthogonal: λ₁(v₁·v₂) = (Av₁)·v₂ = v₁·(Av₂) = λ₂(v₁·v₂) ⇒ v₁·v₂ = 0.',
    solution:`<p>Since A = Aᵀ and ${fs(l1)} ≠ ${fs(l2)}, v₁·v₂ = 0: ${fs(v1[0])}·${fsp(a)} + ${fsp(v1[1])}·${fsp(b)} + ${fsp(v1[2])}h = 0 ⇒ h = ${fs(h)}.</p>`, _d:{v1,a,b} };
}),
mk('54-11-singular-values','54-11',3,r=>{
  const shape = r.pick([[2,2],[3,2],[2,3]]); const A = Array.from({length:shape[0]},()=>rvec(r,shape[1],-3,3)); need(rank(A)===2);
  const G2 = shape[0]===2&&shape[1]===3 ? imul(A,T_(A)) : imul(T_(A),A);
  const tr = G2[0][0]+G2[1][1], dt = G2[0][0]*G2[1][1]-G2[0][1]*G2[1][0]; const disc = tr*tr-4*dt;
  const e1 = (tr+Math.sqrt(disc))/2, e2 = (tr-Math.sqrt(disc))/2; const which = r.bool()?1:2; const s = Math.sqrt(which===1?e1:e2);
  const exact = Number.isInteger(Math.round(s*1e9)/1e9) ? Math.round(s) : null;
  return { prompt:`<p>Find the ${which===1?'largest':'smallest nonzero'} singular value of A = ${mat(A)}${exact!==null?'':' (to 3 decimal places)'}.</p>`, kind:'num', answer: exact!==null?exact:r6(s),
    hint:`Singular values are square roots of the eigenvalues of ${shape[0]===2&&shape[1]===3?'AAᵀ (the smaller Gram matrix; same nonzero eigenvalues as AᵀA)':'AᵀA'}.`,
    solution:`<p>${shape[0]===2&&shape[1]===3?'AAᵀ':'AᵀA'} = ${mat(G2)}: λ² − ${tr}λ + ${dt} = 0 ⇒ λ = (${tr} ± √${disc})/2 ≈ ${dn(e1.toFixed(4))}, ${dn(e2.toFixed(4))}. σ = √λ ≈ ${Math.sqrt(e1).toFixed(4)}, ${Math.sqrt(e2).toFixed(4)}.</p>`, _d:{A, which} };
}),
mk('54-11-svd-sq','54-11',3,r=>{
  const shape = r.pick([[2,2],[3,2]]); const A = Array.from({length:shape[0]},()=>rvec(r,2,-3,3)); need(rank(A)===2);
  const G2 = imul(T_(A),A); const tr = G2[0][0]+G2[1][1], dt = G2[0][0]*G2[1][1]-G2[0][1]*G2[1][0]; const disc = tr*tr-4*dt;
  const sq = Math.round(Math.sqrt(disc)); need(sq*sq===disc && (tr+sq)%2===0 && G2[0][1]!==0);
  const e1 = (tr+sq)/2, e2 = (tr-sq)/2;
  const v = [G2[0][1], e1-G2[0][0]]; const v1 = [F1, fr(v[1], v[0])];
  const ask = r.bool() ? 'sq' : 'v';
  return { prompt:`<p>For A = ${mat(A)}, ${ask==='sq'?'find σ₁² and σ₂² (the squares of the singular values, larger first).':'find the right singular vector v₁ (for the largest singular value), scaled so its first entry is 1.'}</p>`, kind:'list', answer: ask==='sq'?[e1,e2]:ansL(v1),
    hint:'Eigen-decompose AᵀA: its eigenvalues are σᵢ², its unit eigenvectors are the right singular vectors vᵢ.',
    solution:`<p>AᵀA = ${mat(G2)}, eigenvalues ${e1}, ${e2} ⇒ σ₁² = ${e1}, σ₂² = ${e2}. (AᵀA − ${e1}I)v = 0 gives v₁ ∥ ${tup(v)} ∝ ${tup(v1)}.</p>`, _d:{A, ask} };
}),
mk('54-11-svd-bases','54-11',4,r=>{
  const m = r.int(3,5), n = r.int(3,5), rk = r.int(1, Math.min(m,n)-1);
  const target = r.pick(['Col A','Nul A','Row A','Nul Aᵀ']);
  const cl = (w,k,M)=>k===1?`the ${w} column of ${M}`:`the ${w} ${k} columns of ${M}`;
  const L = { 'Col A':cl('first',rk,'U'), 'Nul Aᵀ':cl('last',m-rk,'U'), 'Row A':cl('first',rk,'V'), 'Nul A':cl('last',n-rk,'V') };
  const o = mc(r, L[target], Object.values(L).filter(x=>x!==L[target]), [`all ${n} columns of V`]);
  const sv = Array.from({length:rk},()=>r.int(1,9)).sort((a,b)=>b-a);
  return { prompt:`<p>A is ${m}×${n} with SVD A = UΣVᵀ, where Σ has nonzero singular values ${sv.join(', ')} (so rank A = ${rk}). Which vectors form an orthonormal basis for <b>${target}</b>?</p>`, kind:'mc', ...o,
    hint:'Av_i = σᵢuᵢ. The uᵢ for σᵢ ≠ 0 span Col A; the vᵢ for σᵢ = 0 span Nul A; Row A = (Nul A)⊥; Nul Aᵀ = (Col A)⊥.',
    solution:`<p>Av_i = σᵢu_i: for i ≤ ${rk} this gives Col A = Span{u₁…u${sub(rk)}} and the remaining v's (σ = 0) give Nul A = Span{v${sub(rk+1)}…v${sub(n)}}. Orthogonal complements: Row A = Span{v₁…v${sub(rk)}}, Nul Aᵀ = Span{u${sub(rk+1)}…u${sub(m)}}. Answer: ${L[target]}.</p>`, _d:{m,n,rk,target,L} };
}),
mk('54-11-svd-rank','54-11',4,r=>{
  const m = r.int(2,6), n = r.int(2,6); const rk = r.int(1, Math.min(m,n)); const sv = Array.from({length:Math.min(m,n)},(_,i)=>i<rk?r.int(1,12):0).sort((a,b)=>b-a);
  const ask = r.pick(['rank','nul','nulT']); const val = {rank:rk, nul:n-rk, nulT:m-rk}[ask];
  const Q = {rank:'rank A', nul:'dim Nul A', nulT:'dim Nul Aᵀ'}[ask];
  return { prompt:`<p>A is ${m}×${n} with singular values ${sv.join(', ')}. Find ${Q}.</p>`, kind:'num', answer: val,
    hint:'rank A = number of NONZERO singular values; then use rank + dim Nul A = n and rank + dim Nul Aᵀ = m.',
    solution:`<p>${rk} nonzero singular values ⇒ rank A = ${rk}; dim Nul A = ${n} − ${rk} = ${n-rk}; dim Nul Aᵀ = ${m} − ${rk} = ${m-rk}. ${Q} = ${val}.</p>`, _d:{m,n,sv,ask} };
}, {classes:[0,1,2,3,4], of:q=>q.answer}),
mk('54-11-tf','54-11',4,r=>{
  const {A} = symMat(r, r.bool()); const B = A.map(x=>x.slice()); const sym = r.bool();
  if(!sym){ const i = r.int(0,1), j = r.int(i+1,2); B[i][j] += rnz(r,-2,2); }
  const st = r.pick(['orth','realorth']);
  return { prompt:`<p>True or false: the matrix ${mat(B)} is orthogonally diagonalizable${st==='realorth'?' (has an orthonormal basis of ℝ³ consisting of eigenvectors)':''}.</p>`, kind:'tf', answer: sym,
    hint:'Spectral theorem: a real matrix is orthogonally diagonalizable ⇔ it is symmetric.',
    solution:`<p>${sym?'The matrix equals its transpose, so by the spectral theorem it is orthogonally diagonalizable. TRUE.':'It is not symmetric (compare the entries mirrored across the diagonal). If A = PDPᵀ with P orthogonal then Aᵀ = PDᵀPᵀ = A, so a non-symmetric matrix can never be orthogonally diagonalized. FALSE.'}</p>`, _d:{A:B} };
}),
];

// ================================================================ 54-12  Nagle 4.2–4.5
// Exponential-trig-polynomial term algebra: expression = Map "m|c" / "m|s" -> F, meaning coef·tᵐ·e^{kt}·cos(ωt) (or sin), k, ω fixed.
function exAdd(A,B,sc){ const o = new Map(A); for(const [key,v] of B){ const nv = (o.get(key)||F0).add(sc===undefined?v:v.mul(sc)); if(nv.isZero()) o.delete(key); else o.set(key,nv); } return o; }
function exD(E,k,w){ const o = new Map(); const put=(m,t,v)=>{ if(v.isZero()) return; const key=m+'|'+t; const nv=(o.get(key)||F0).add(v); if(nv.isZero()) o.delete(key); else o.set(key,nv); };
  for(const [key,v] of E){ const [ms,t] = key.split('|'); const m=+ms;
    if(m>0) put(m-1,t,v.mul(m)); put(m,t,v.mul(k));
    if(w!==0){ if(t==='c') put(m,'s',v.mul(-w)); else put(m,'c',v.mul(w)); } }
  return o; }
function exL(E,L,k,w){ const d1 = exD(E,k,w), d2 = exD(d1,k,w); return exAdd(exAdd(new Map([...E].map(([a,v])=>[a,v.mul(L.c)])), d1, F.of(L.b)), d2, F.of(L.a)); }
function exEval(E,k,w,t){ let s=0; for(const [key,v] of E){ const [ms,tt]=key.split('|'); s += v.toNum()*Math.pow(t,+ms)*Math.exp(k*t)*(w===0?1:(tt==='c'?Math.cos(w*t):Math.sin(w*t))); } return s; }
function charMult(L,k,w){ const re = L.a*(k*k-w*w)+L.b*k+L.c, im = (2*L.a*k+L.b)*w; if(w!==0) return (re===0&&im===0)?1:0; if(re!==0) return 0; return (2*L.a*k+L.b===0)?2:1; }
// try to solve L[Σ xᵢ φᵢ] = g with basis terms [[m,'c'|'s'],...]; returns coefficient array (F) or null
function ucWork(L,k,w,U){ // the coefficient-matching equations for this instance
  const letters = 'ABCDEFGH'; const imgs = U.basis.map(([m,t])=>exL(new Map([[m+'|'+t,F1]]),L,k,w));
  const keys = new Set([...U.g.keys()]); imgs.forEach(I=>I.forEach((_,key)=>keys.add(key)));
  const eqs = [...keys].sort().map(key=>{ const [m,t]=key.split('|'); const lhs = lin(imgs.map(I=>I.get(key)||F0), U.basis.map((_,i)=>letters[i])); return `[${termS(+m,k,w,t)}]: ${lhs} = ${fs(U.g.get(key)||F0)}`; });
  const named = U.basis.map(([m,t],i)=>letters[i]+'·'+termS(m,k,w,t)).join(' + ');
  return `Write y_p = ${named}. Substituting into ${odeS(L)} and collecting like terms gives one equation per term: ${eqs.join('; ')}. Solving: ${U.basis.map((_,i)=>letters[i]+' = '+fs(U.x[i])).join(', ')}`;
}
function ivpWork(H, rhs, c, t1, ypAt){ // equations for c₁, c₂ and the evaluation
  const M = [[H.v0[0][0],H.v0[1][0]],[H.v0[0][1],H.v0[1][1]]];
  const e1 = `${lin(M[0],['c₁','c₂'])} = ${fs(rhs[0])}`, e2 = `${lin(M[1],['c₁','c₂'])} = ${fs(rhs[1])}`;
  let out = `From y(0): ${e1}; from y′(0): ${e2}. ${solveWork(M,rhs,c,'c')}.`;
  if(t1!==undefined){ const y1=H.f[0](t1), y2=H.f[1](t1); out += ` At t = ${t1}: y₁ = ${d5(y1)}, y₂ = ${d5(y2)}${ypAt!==undefined?', y_p = '+d5(ypAt):''}, so y = (${fs(c[0])})(${d5(y1)}) + (${fs(c[1])})(${d5(y2)})${ypAt!==undefined?' + ('+d5(ypAt)+')':''}.`; }
  return out;
}
function ucTry(L,k,w,g,basis){
  const imgs = basis.map(([m,t])=>exL(new Map([[m+'|'+t,F1]]),L,k,w));
  const keys = new Set([...g.keys()]); imgs.forEach(I=>I.forEach((_,key)=>keys.add(key)));
  const rows = [...keys].map(key=>imgs.map(I=>I.get(key)||F0).concat([g.get(key)||F0]));
  if(!rows.length) return null;
  const {R, piv} = rref(rows); const n = basis.length;
  if(piv.includes(n) || piv.length<n) return null;
  return basis.map((_,i)=>R[i][n]);
}
function gExpr(Pg,Qg){ const g=new Map(); Pg.forEach((v,m)=>{ if(v) g.set(m+'|c',F.of(v)); }); (Qg||[]).forEach((v,m)=>{ if(v) g.set(m+'|s',F.of(v)); }); return g; }
function ucSolve(L,k,w,Pg,Qg){
  const s = charMult(L,k,w); const d = Math.max(Pg.length, (Qg||[]).length)-1;
  const basis = []; for(let j=d;j>=0;j--){ basis.push([s+j,'c']); if(w!==0) basis.push([s+j,'s']); }
  const g = gExpr(Pg,Qg); const x = ucTry(L,k,w,g,basis); if(!x) throw new Error('uc failed');
  const E = new Map(); basis.forEach(([m,t],i)=>{ if(!x[i].isZero()) E.set(m+'|'+t,x[i]); });
  return { s, d, basis, x, E, g };
}
function expS(k){ return k===0?'':`e<sup>${k===1?'':k===-1?'−':fs(k)}t</sup>`; }
function trigS(w,t){ return w===0?'':(t==='c'?'cos ':'sin ')+(w===1?'t':w+'t'); }
function termS(m,k,w,t){ const p = [m===0?'':(m===1?'t':'t'+sup(m)), expS(k), trigS(w,t)].filter(x=>x); return p.length?p.join(' '):'1'; }
function exprS(E,k,w){ const keys=[...E.keys()].sort((a,b)=>(+b.split('|')[0])-(+a.split('|')[0])||a.localeCompare(b)); return lin(keys.map(x=>E.get(x)), keys.map(x=>{ const [m,t]=x.split('|'); const s=termS(+m,k,w,t); return s==='1'?'':s; })); }
function odeS(L){ return lin([L.a,L.b,L.c],['y″','y′','y']); }
function pickRoots(r, kind){
  kind = kind || r.pick(['real','rep','cx']);
  if(kind==='real'){ const [r1,r2] = r.sample([-4,-3,-2,-1,0,1,2,3],2); return {kind,r1,r2,b:-(r1+r2),c:r1*r2}; }
  if(kind==='rep'){ const r0 = rnz(r,-3,3); return {kind,r:r0,b:-2*r0,c:r0*r0}; }
  const al = r.int(-2,2), be = r.int(1,3); return {kind,al,be,b:-2*al,c:al*al+be*be};
}
function homInfo(R){ // basis functions, their values & derivatives at 0, and display string
  if(R.kind==='real') return { f:[t=>Math.exp(R.r1*t), t=>Math.exp(R.r2*t)], v0:[[1,R.r1],[1,R.r2]], s:`c₁${expS(R.r1)||''} + c₂${expS(R.r2)||''}`.replace(/c₁ \+/,'c₁ +'), roots:`r = ${fs(R.r1)}, ${fs(R.r2)}` };
  if(R.kind==='rep') return { f:[t=>Math.exp(R.r*t), t=>t*Math.exp(R.r*t)], v0:[[1,R.r],[0,1]], s:`(c₁ + c₂t)${expS(R.r)}`, roots:`r = ${fs(R.r)} (double)` };
  return { f:[t=>Math.exp(R.al*t)*Math.cos(R.be*t), t=>Math.exp(R.al*t)*Math.sin(R.be*t)], v0:[[1,R.al],[0,R.be]], s:`${expS(R.al)}(c₁ ${trigS(R.be,'c')} + c₂ ${trigS(R.be,'s')})`, roots:`r = ${fs(R.al)} ± ${R.be===1?'':R.be}i` };
}
function trialS(s,k,w,d,letters){ // display trial form
  let li = 0; const L = letters || 'ABCDEFGH';
  const pol = ()=>{ const terms=[]; for(let j=d;j>=0;j--) terms.push(L[li++]+(j===0?'':j===1?'t':'t'+sup(j))); return terms.length>1?'('+terms.join(' + ')+')':terms[0]; };
  const pre = (s===0?'':s===1?'t':'t'+sup(s));
  if(w===0){ const P = pol(); const core = P.startsWith('(') ? pre+P : P+pre; return [core, expS(k)].filter(x=>x).join(' '); }
  const P = pol(), Q = pol();
  return `${pre}${expS(k)?(pre?' ':'')+expS(k):''}${pre||expS(k)?'·':''}[${P} ${trigS(w,'c')} + ${Q} ${trigS(w,'s')}]`;
}
function forcingCase(r, L, opts){ // returns {k,w,Pg,Qg}
  opts = opts||{};
  const t = r.pick(opts.types || ['exp','poly','trig','texp','exptrig']);
  if(t==='exp'){ const k = r.pick([r.int(-3,3), ...(opts.res?[]:[])]); return {k, w:0, Pg:[rnz(r,-6,6)], Qg:[]}; }
  if(t==='poly'){ need(L.c!==0); const deg = r.int(1,2); return {k:0, w:0, Pg:Array.from({length:deg+1},(_,i)=>i===deg?rnz(r,-4,4):r.int(-4,4)), Qg:[]}; }
  if(t==='trig'){ const w = r.int(1,3); return {k:0, w, Pg:[r.int(-5,5)], Qg:[r.int(-5,5)]}; }
  if(t==='texp'){ const k = r.int(-2,2); return {k, w:0, Pg:[r.int(-4,4), rnz(r,-4,4)], Qg:[]}; }
  const k = r.int(-2,2), w = r.int(1,2); return {k, w, Pg:[r.int(-4,4)], Qg:[r.int(-4,4)]};
}
function fcS(fc){ return exprS(gExpr(fc.Pg,fc.Qg), fc.k, fc.w); }
G['54-12'] = [
mk('54-12-gen-form','54-12',0,r=>{
  const R = pickRoots(r); const L = {a:1,b:R.b,c:R.c}; const H = homInfo(R);
  const opts = []; const add = (txt,fns)=>{ if(!opts.some(o=>o.txt===txt)) opts.push({txt,fns}); };
  const E = (k)=>t=>Math.exp(k*t);
  add(`y = ${H.s}`, H.f);
  if(R.kind==='real'){ if(!(R.r1===-R.r2)) add(`y = c₁${expS(-R.r1)} + c₂${expS(-R.r2)}`, [E(-R.r1),E(-R.r2)]); add(`y = (c₁ + c₂t)${expS(R.r1)}`, [E(R.r1), t=>t*Math.exp(R.r1*t)]); add(`y = c₁${expS(R.r1)} ${trigS(Math.abs(R.r2)||1,'c')} + c₂${expS(R.r1)} ${trigS(Math.abs(R.r2)||1,'s')}`, [t=>Math.exp(R.r1*t)*Math.cos((Math.abs(R.r2)||1)*t), t=>Math.exp(R.r1*t)*Math.sin((Math.abs(R.r2)||1)*t)]); { const A1=[R.r1+R.r2,R.r1*R.r2].sort(), B1=[R.r1,R.r2].sort(); if(A1[0]!==A1[1] && !(A1[0]===B1[0]&&A1[1]===B1[1])) add(`y = c₁${expS(R.r1+R.r2)} + c₂${expS(R.r1*R.r2)}`, [E(R.r1+R.r2),E(R.r1*R.r2)]); } }
  else if(R.kind==='rep'){ add(`y = c₁${expS(R.r)} + c₂${expS(-R.r)}`, [E(R.r),E(-R.r)]); add(`y = (c₁ + c₂t)${expS(-R.r)}`, [E(-R.r), t=>t*Math.exp(-R.r*t)]); add(`y = c₁${expS(R.r)} + c₂t²${expS(R.r)}`, [E(R.r), t=>t*t*Math.exp(R.r*t)]); add(`y = c₁${expS(2*R.r)} + c₂t${expS(2*R.r)}`, [E(2*R.r), t=>t*Math.exp(2*R.r*t)]); }
  else { const {al,be} = R; add(`y = ${expS(be)}(c₁ ${trigS(Math.abs(al)||2,'c')} + c₂ ${trigS(Math.abs(al)||2,'s')})`, [t=>Math.exp(be*t)*Math.cos((Math.abs(al)||2)*t), t=>Math.exp(be*t)*Math.sin((Math.abs(al)||2)*t)]);
    add(`y = ${expS(-al)}(c₁ ${trigS(be,'c')} + c₂ ${trigS(be,'s')})`, [t=>Math.exp(-al*t)*Math.cos(be*t), t=>Math.exp(-al*t)*Math.sin(be*t)]);
    add(`y = c₁${expS(al+be)} + c₂${expS(al-be)}`, [E(al+be),E(al-be)]);
    add(`y = ${expS(al)}(c₁ ${trigS(2*be,'c')} + c₂ ${trigS(2*be,'s')})`, [t=>Math.exp(al*t)*Math.cos(2*be*t), t=>Math.exp(al*t)*Math.sin(2*be*t)]); }
  need(opts.length>=4);
  const o = mc(r, opts[0].txt, opts.slice(1).map(x=>x.txt)); const fmap = {}; opts.forEach(x=>fmap[x.txt]=x.fns);
  return { prompt:`<p>Find the general solution of ${odeS(L)} = 0.</p>`, kind:'mc', ...o,
    hint:'Auxiliary equation r² + br + c = 0: distinct real roots → two exponentials; repeated root r → (c₁ + c₂t)e^{rt}; complex α ± βi → e^{αt}(c₁cos βt + c₂sin βt).',
    solution:`<p>Auxiliary equation r² ${lin([L.b,L.c],['r',''])==='0'?'':'+ ('+lin([L.b,L.c],['r',''])+')'} = 0 ⇒ ${H.roots}. General solution: y = ${H.s}.</p>`, _d:{L, fmap} };
}),
mk('54-12-char-roots','54-12',0,r=>{
  const p = r.int(1,3), q = r.int(1,3), u = rnz(r,-5,5), v = r.int(-5,5); const r1 = fr(u,p), r2 = fr(v,q); need(!r1.eq(r2) && (p>1||q>1));
  const a = p*q, b = -(p*v+q*u), c = u*v; const g = gcd(gcd(a,b),c); const L = {a:a/g, b:b/g, c:c/g};
  return { prompt:`<p>The equation ${odeS(L)} = 0 has solutions of the form y = e<sup>rt</sup>. Find both values of r.</p>`, kind:'list', unordered:true, answer: ansL([r1,r2]),
    hint:'Substitute y = e^{rt}: ar² + br + c = 0. Factor or use the quadratic formula.',
    solution:`<p>Auxiliary equation ${lin([L.a,L.b,L.c],['r²','r',''])} = 0 factors as (${lin([p,-u],['r',''])})(${lin([q,-v],['r',''])}) = 0 (up to a constant) ⇒ r = ${fs(r1)}, ${fs(r2)}. General solution y = c₁e<sup>${fs(r1)}t</sup> + c₂e<sup>${fs(r2)}t</sup>.</p>`, _d:{L} };
}),
mk('54-12-ivp-hom','54-12',1,r=>{
  const R = pickRoots(r); const L = {a:1,b:R.b,c:R.c}; const H = homInfo(R); const y0 = r.int(-4,4), v0 = r.int(-5,5); need(y0||v0);
  const M = [[H.v0[0][0],H.v0[1][0]],[H.v0[0][1],H.v0[1][1]]]; const c = fmv(inv(M),[y0,v0]);
  const t1 = r.pick([1,0.5]); const val = c[0].toNum()*H.f[0](t1)+c[1].toNum()*H.f[1](t1); need(Math.abs(val)<1e5);
  return { prompt:`<p>Solve ${odeS(L)} = 0, y(0) = ${fs(y0)}, y′(0) = ${fs(v0)}. Give y(${t1}) to 3 decimal places.</p>`, kind:'num', answer: r6(val),
    hint:'Roots of the auxiliary equation → general solution; then use y(0), y′(0) to get c₁, c₂.',
    solution:`<p>Auxiliary equation r² ${L.b<0?'−':'+'} ${Math.abs(L.b)}r ${L.c<0?'−':'+'} ${Math.abs(L.c)} = 0: ${H.roots} ⇒ y = ${H.s}. ${ivpWork(H,[F.of(y0),F.of(v0)],c,t1)} y(${t1}) ≈ ${dn(val.toFixed(4))}.</p>`, _d:{L,y0,v0,t1} };
}),
mk('54-12-ivp-forced','54-12',1,r=>{
  const R = pickRoots(r); const L = {a:1,b:R.b,c:R.c}; const H = homInfo(R);
  const fc = forcingCase(r, L, {types:['exp','poly','trig']}); need(charMult(L,fc.k,fc.w)===0);
  const U = ucSolve(L,fc.k,fc.w,fc.Pg,fc.Qg); const yp0 = F.of(0).add([...U.E].reduce((s,[key,v])=>{ const [m,t]=key.split('|'); return (+m===0&&t==='c')?s.add(v):s; },F0));
  const D1 = exD(U.E,fc.k,fc.w); const yp1 = [...D1].reduce((s,[key,v])=>{ const [m,t]=key.split('|'); return (+m===0&&t==='c')?s.add(v):s; },F0);
  const y0 = r.int(-3,3), v0 = r.int(-4,4);
  const M = [[H.v0[0][0],H.v0[1][0]],[H.v0[0][1],H.v0[1][1]]]; const c = fmv(inv(M),[F.of(y0).sub(yp0), F.of(v0).sub(yp1)]);
  const t1 = r.pick([1,0.5]); const val = c[0].toNum()*H.f[0](t1)+c[1].toNum()*H.f[1](t1)+exEval(U.E,fc.k,fc.w,t1); need(Math.abs(val)<1e5);
  return { prompt:`<p>Solve the IVP ${odeS(L)} = ${fcS(fc)}, y(0) = ${fs(y0)}, y′(0) = ${fs(v0)}. Give y(${t1}) to 3 decimal places.</p>`, kind:'num', answer: r6(val),
    hint:'y = y_h + y_p: find y_p by undetermined coefficients FIRST, then apply the initial conditions to the whole y (not to y_h alone).',
    solution:`<p>${H.roots} ⇒ y_h = ${H.s}. Undetermined coefficients (s = 0, no resonance): ${ucWork(L,fc.k,fc.w,U)}, so y_p = ${exprS(U.E,fc.k,fc.w)}, with y_p(0) = ${fs(yp0)}, y_p′(0) = ${fs(yp1)}. Initial conditions on the WHOLE y = y_h + y_p: ${ivpWork(H,[F.of(y0).sub(yp0),F.of(v0).sub(yp1)],c,t1,exEval(U.E,fc.k,fc.w,t1))} y(${t1}) ≈ ${dn(val.toFixed(4))}.</p>`, _d:{L,fc,y0,v0,t1} };
}),
mk('54-12-find-ode','54-12',2,r=>{
  const R = pickRoots(r); const H = homInfo(R);
  const desc = R.kind==='real' ? `${expS(R.r1)||'1'} and ${expS(R.r2)||'1'}` : R.kind==='rep' ? `${expS(R.r)} and t${expS(R.r)}` : `${expS(R.al)}${R.al?' ':''}${trigS(R.be,'c')} and ${expS(R.al)}${R.al?' ':''}${trigS(R.be,'s')}`;
  return { prompt:`<p>The functions ${desc} form a fundamental solution set of y″ + by′ + cy = 0. Find b and c.</p>`, kind:'list', answer:[R.b, R.c],
    hint:'Read off the roots of the auxiliary equation, then (r − r₁)(r − r₂) = r² + br + c.',
    solution:`<p>The solutions correspond to ${H.roots}. Auxiliary polynomial ${R.kind==='cx'?'(r − α)² + β²':'(r − r₁)(r − r₂)'} = r² ${lin([R.b,R.c],['r',''])==='0'?'':'+ ('+lin([R.b,R.c],['r',''])+')'} ⇒ b = ${R.b}, c = ${R.c}.</p>`, _d:{fns:H.f} };
}),
mk('54-12-uc-coef','54-12',3,r=>{
  const res = r.int(0,2)>0; const R = pickRoots(r); const L = {a:1,b:R.b,c:R.c};
  let fc;
  if(res){ // force resonance: forcing exponent / frequency matches a root
    if(R.kind==='real'){ const k = r.pick([R.r1,R.r2]); fc = r.bool()? {k,w:0,Pg:[rnz(r,-6,6)],Qg:[]} : {k,w:0,Pg:[r.int(-4,4),rnz(r,-4,4)],Qg:[]}; }
    else if(R.kind==='rep'){ fc = {k:R.r,w:0,Pg:[rnz(r,-6,6)],Qg:[]}; }
    else fc = {k:R.al, w:R.be, Pg:[r.int(-5,5)], Qg:[r.int(-5,5)]};
  } else fc = forcingCase(r, L);
  need(fc.Pg.some(x=>x)||fc.Qg.some(x=>x));
  const U = ucSolve(L,fc.k,fc.w,fc.Pg,fc.Qg); const nz = U.basis.map((b,i)=>i).filter(i=>!U.x[i].isZero()); need(nz.length>0);
  const i = r.pick(nz); const [m,t] = U.basis[i]; need(Math.abs(U.x[i].n)<=2000 && U.x[i].d<=2000);
  return { prompt:`<p>Use undetermined coefficients to find a particular solution of ${odeS(L)} = ${fcS(fc)}. (Use the standard trial form with the smallest power tˢ that works; it contains no solutions of the homogeneous equation.) What is the coefficient of <b>${termS(m,fc.k,fc.w,t)}</b> in y_p?</p>`, kind:'num', answer: ans(U.x[i]),
    hint:'Trial form tˢ·e^{kt}(polynomial·cos + polynomial·sin), where s = multiplicity of k + iω as a root of the auxiliary equation. Substitute and match coefficients.',
    solution:`<p>Auxiliary roots: ${homInfo(R).roots}. ${fc.w===0?'k = '+fc.k:'k + iω = '+fc.k+' + '+fc.w+'i'} is a root of multiplicity s = ${U.s}${U.s?' (resonance ⇒ multiply by t'+(U.s>1?sup(U.s):'')+')':''}. Trial: y_p = ${trialS(U.s,fc.k,fc.w,U.d)}. ${ucWork(L,fc.k,fc.w,U)}, so y_p = ${exprS(U.E,fc.k,fc.w)}. Coefficient of ${termS(m,fc.k,fc.w,t)}: ${fs(U.x[i])}.</p>`,
    _d:{L, fc, basis:U.basis, x:U.x.map(v=>v.toNum()), i} };
}),
mk('54-12-trial-form','54-12',3,r=>{
  const R = pickRoots(r); const L = {a:1,b:R.b,c:R.c}; let fc;
  if(r.int(0,2)>0){ if(R.kind==='real'){ const k=r.pick([R.r1,R.r2]); fc={k,w:0,Pg:Array.from({length:r.int(1,2)},(_,j)=>rnz(r,-4,4)),Qg:[]}; } else if(R.kind==='rep') fc={k:R.r,w:0,Pg:Array.from({length:r.int(1,2)},()=>rnz(r,-4,4)),Qg:[]}; else fc={k:R.al,w:R.be,Pg:Array.from({length:r.int(1,2)},()=>rnz(r,-3,3)),Qg:[rnz(r,-3,3)]}; }
  else fc = forcingCase(r, L);
  const s = charMult(L,fc.k,fc.w); const d = Math.max(fc.Pg.length,fc.Qg.length)-1; const g = gExpr(fc.Pg,fc.Qg); need(g.size>0);
  const mkBasis = (ss,dd,both,full)=>{ const b=[]; for(let j=dd;j>=0;j--){ if(!full && j<dd) continue; b.push([ss+j,'c']); if(fc.w!==0 && both) b.push([ss+j,'s']); } return b; };
  const cands = [];
  const disp = (ss,dd,both,full)=>{ if(fc.w===0||both){ if(full) return trialS(ss,fc.k,fc.w,dd); const pre=(ss+dd===0?'':ss+dd===1?'t':'t'+sup(ss+dd)); return fc.w===0?('A'+pre+(expS(fc.k)?' '+expS(fc.k):'')).replace(/^A$/,'A'):`${pre}${expS(fc.k)?' '+expS(fc.k):''}·[A ${trigS(fc.w,'c')} + B ${trigS(fc.w,'s')}]`; }
    let li=0; const L2='ABCDEFGH'; const terms=[]; for(let j=dd;j>=0;j--) terms.push(L2[li++]+(j===0?'':j===1?'t':'t'+sup(j))); const P=terms.length>1?'('+terms.join(' + ')+')':terms[0]; const pre=(ss===0?'':ss===1?'t':'t'+sup(ss)); return `${pre}${expS(fc.k)?(pre?' ':'')+expS(fc.k):''}${pre||expS(fc.k)?'·':''}${P} ${trigS(fc.w,'c')}`; };
  const correct = disp(s,d,true,true); const meta = {}; meta[correct] = {basis:mkBasis(s,d,true,true), k:fc.k};
  const tryAdd = (ss,dd,both,full,kk)=>{ if(ss<0) return; const txt = kk===undefined?disp(ss,dd,both,full):disp(ss,dd,both,full).replace(expS(fc.k), expS(kk)); const basis = mkBasis(ss,dd,both,full);
    if(txt===correct || meta[txt]) return; if((kk===undefined||kk===fc.k) && ucTry(L,fc.k,fc.w,g,basis)) return; meta[txt]={basis, k:kk===undefined?fc.k:kk}; cands.push(txt); };
  tryAdd(s-1,d,true,true); tryAdd(s+1,d,true,true); tryAdd(s,d,false,true); if(d>0) tryAdd(s,d,true,false); tryAdd(s+2,d,true,true); if(fc.k!==0 && expS(-fc.k)) tryAdd(s,d,true,true,-fc.k); if(s>0) tryAdd(s-1,d,false,true);
  need(cands.length>=3);
  const o = mc(r, correct, cands);
  return { prompt:`<p>Which is the correct form of the trial particular solution for ${odeS(L)} = ${fcS(fc)} (undetermined coefficients; do not solve)?</p>`, kind:'mc', ...o,
    hint:'Match the forcing term: keep every lower power of t and BOTH cos and sin; then multiply by tˢ where s = multiplicity of k + iω as an auxiliary root.',
    solution:`<p>Auxiliary roots: ${homInfo(R).roots}. The forcing has ${fc.w===0?'exponent k = '+fc.k:'k + iω = '+fc.k+' + '+fc.w+'i'} and polynomial degree ${d}, so s = ${s}. Trial: y_p = ${correct}. ${s?'Without the factor t'+(s>1?sup(s):'')+' the trial would contain homogeneous solutions and the coefficients could not be matched.':''}</p>`, _d:{L, fc, meta} };
}),
mk('54-12-form-count','54-12',4,r=>{
  const R = pickRoots(r); const L = {a:1,b:R.b,c:R.c};
  const pieces = []; const n = 2; const used = new Set();
  for(let p=0;p<n;p++){ let fc; if(p===0 && r.bool()){ fc = R.kind==='real'?{k:r.pick([R.r1,R.r2]),w:0,Pg:Array.from({length:r.int(1,3)},()=>rnz(r,-3,3)),Qg:[]} : R.kind==='rep'?{k:R.r,w:0,Pg:[rnz(r,-3,3)],Qg:[]} : {k:R.al,w:R.be,Pg:Array.from({length:r.int(1,2)},()=>rnz(r,-3,3)),Qg:[]}; } else fc = forcingCase(r,L); const key = fc.k+'|'+fc.w; need(!used.has(key)); used.add(key); pieces.push(fc); }
  const info = pieces.map(fc=>({s:charMult(L,fc.k,fc.w), d:Math.max(fc.Pg.length,fc.Qg.length)-1, cnt:(Math.max(fc.Pg.length,fc.Qg.length))*(fc.w?2:1)}));
  const total = info.reduce((s,x)=>s+x.cnt,0);
  let li = 0; const letters='ABCDEFGHIJKLMN'; const forms = pieces.map((fc,i)=>{ const f = trialS(info[i].s,fc.k,fc.w,info[i].d,letters.slice(li)); li += info[i].cnt; return f; });
  return { prompt:`<p>For ${odeS(L)} = ${pieces.map(fcS).map(x=>'('+x+')').join(' + ')}, write down (do not solve) the trial form of y_p for undetermined coefficients. How many undetermined coefficients does it contain in total?</p>`, kind:'num', answer: total,
    hint:'Superposition: one trial block per forcing type. A degree-d polynomial factor needs d+1 coefficients, doubled when both cos and sin appear. The tˢ factor doesn\'t change the count.',
    solution:`<p>Auxiliary roots: ${homInfo(R).roots}. Blocks: ${pieces.map((fc,i)=>`for ${fcS(fc)}: ${forms[i]} (s = ${info[i].s}, ${info[i].cnt} coefficient${info[i].cnt>1?'s':''})`).join('; ')}. Total = ${total}.</p>`, _d:{L, pieces} };
}, {classes:[2,3,4,5,6], of:q=>q.answer}),
mk('54-12-form-power','54-12',4,r=>{
  const R = pickRoots(r); const L = {a:1,b:R.b,c:R.c}; let fc;
  const roll = r.int(0,3);
  if(roll===0) fc = forcingCase(r,L); else if(R.kind==='real') fc={k:r.pick([R.r1,R.r2]),w:0,Pg:[r.int(-3,3),rnz(r,-3,3)].slice(0,r.int(1,2)),Qg:[]}; else if(R.kind==='rep') fc={k:R.r,w:0,Pg:[rnz(r,-3,3)],Qg:[]}; else fc={k:R.al,w:R.be,Pg:[rnz(r,-3,3)],Qg:[r.int(-3,3)]};
  if(!fc.Pg.some(x=>x)) fc.Pg[fc.Pg.length-1]=1;
  const s = charMult(L,fc.k,fc.w);
  return { prompt:`<p>For ${odeS(L)} = ${fcS(fc)}, the trial particular solution must be multiplied by tˢ. Find s.</p>`, kind:'num', answer: s,
    hint:'s = number of times k + iω (from the forcing e^{kt}cos ωt / sin ωt) occurs as a root of the auxiliary equation: 0, 1 or 2.',
    solution:`<p>Auxiliary roots: ${homInfo(R).roots}. Forcing number ${fc.w===0?fs(fc.k):fc.k+' + '+fc.w+'i'} is a root of multiplicity ${s}. So s = ${s}: y_p = ${trialS(s,fc.k,fc.w,Math.max(fc.Pg.length,fc.Qg.length)-1)}.</p>`, _d:{L, fc} };
}, {classes:[0,1,2], of:q=>q.answer}),
mk('54-12-superposition','54-12',5,r=>{
  const R = pickRoots(r); const L = {a:1,b:R.b,c:R.c}; const H = homInfo(R);
  const fc = forcingCase(r,L,{types:['exp','trig','poly']}); need(charMult(L,fc.k,fc.w)===0); const U = ucSolve(L,fc.k,fc.w,fc.Pg,fc.Qg);
  const alpha = r.pick([2,3,-1,-2,4]);
  // given: y1 = U.E solves L[y] = g ; ask IVP L[y] = alpha*g, y(0)=0, y'(0)=v0
  const y0 = r.int(-2,2), v0 = r.int(-3,3);
  const at0 = E => [...E].reduce((s,[key,v])=>{ const [m,t]=key.split('|'); return (+m===0&&t==='c')?s.add(v):s; },F0);
  const yp0 = at0(U.E).mul(alpha), yp1 = at0(exD(U.E,fc.k,fc.w)).mul(alpha);
  const M = [[H.v0[0][0],H.v0[1][0]],[H.v0[0][1],H.v0[1][1]]]; const c = fmv(inv(M),[F.of(y0).sub(yp0), F.of(v0).sub(yp1)]);
  const val = c[0].toNum()*H.f[0](1)+c[1].toNum()*H.f[1](1)+alpha*exEval(U.E,fc.k,fc.w,1); need(Math.abs(val)<1e5);
  const gA = gExpr(fc.Pg.map(x=>x*alpha), fc.Qg.map(x=>x*alpha));
  return { prompt:`<p>Given that u = ${exprS(U.E,fc.k,fc.w)} is a solution of ${odeS(L)} = ${fcS(fc)}, solve ${odeS(L)} = ${exprS(gA,fc.k,fc.w)}, y(0) = ${fs(y0)}, y′(0) = ${fs(v0)}. Give y(1) to 3 decimal places.</p>`, kind:'num', answer: r6(val),
    hint:'Superposition: if L[u] = g then L[αu] = αg. So y = y_h + αu; then fit the initial conditions.',
    solution:`<p>The new forcing is ${dn(alpha)}·(old forcing), so by superposition y_p = ${dn(alpha)}u (y_p(0) = ${fs(yp0)}, y_p′(0) = ${fs(yp1)}). ${H.roots} ⇒ y_h = ${H.s}. Initial conditions on y = y_h + y_p: ${ivpWork(H,[F.of(y0).sub(yp0),F.of(v0).sub(yp1)],c,1,alpha*exEval(U.E,fc.k,fc.w,1))} y(1) ≈ ${dn(val.toFixed(4))}.</p>`, _d:{L, fc, alpha, y0, v0} };
}),
mk('54-12-damping','54-12',5,r=>{
  const cls = r.pick(['over','crit','under','undamped']); const m = r.int(1,4); let b, k;
  if(cls==='crit'){ const q = r.int(1,4); k = m*q*q; b = 2*m*q; } // b² = 4mk
  else if(cls==='undamped'){ b = 0; k = r.int(1,20); }
  else { k = r.int(1,12); b = r.int(1,12); const D = b*b-4*m*k; need(cls==='over'?D>0:D<0); }
  const L = { over:'Overdamped', crit:'Critically damped', under:'Underdamped (oscillates with decaying amplitude)', undamped:'Undamped (simple harmonic motion)' };
  const o = mc(r, L[cls], Object.values(L).filter(x=>x!==L[cls]));
  return { prompt:`<p>A mass–spring system satisfies ${lin([m,b,k],['y″','y′','y'])} = 0 (m = ${m}, b = ${b}, k = ${k}). Classify the motion.</p>`, kind:'mc', ...o,
    hint:'Compare b² with 4mk: > overdamped, = critically damped, < underdamped; b = 0 undamped.',
    solution:`<p>b² − 4mk = ${b*b} − ${4*m*k} = ${b*b-4*m*k}${b===0?' with b = 0':''}. ⇒ ${L[cls]}.</p>`, _d:{m,b,k,cls,label:L[cls]} };
}),
mk('54-12-wronskian','54-12',5,r=>{
  const R = pickRoots(r); const H = homInfo(R); const t0 = r.pick([0,0,1,-1,0.5]);
  const W = t => { if(R.kind==='real') return (R.r2-R.r1)*Math.exp((R.r1+R.r2)*t); if(R.kind==='rep') return Math.exp(2*R.r*t); return R.be*Math.exp(2*R.al*t); };
  const val = W(t0); need(Math.abs(val)<1e5 && Math.abs(val)>1e-4);
  const desc = R.kind==='real' ? `y₁ = ${expS(R.r1)||'1'}, y₂ = ${expS(R.r2)||'1'}` : R.kind==='rep' ? `y₁ = ${expS(R.r)}, y₂ = t${expS(R.r)}` : `y₁ = ${expS(R.al)}${R.al?' ':''}${trigS(R.be,'c')}, y₂ = ${expS(R.al)}${R.al?' ':''}${trigS(R.be,'s')}`;
  const exact = Number.isInteger(val);
  return { prompt:`<p>Compute the Wronskian W[y₁, y₂](${dn(t0)}) for ${desc}${exact?'':' (to 3 decimal places)'}. (A nonzero value shows they are linearly independent solutions.)</p>`, kind:'num', answer: exact?val:r6(val),
    hint:'W = y₁y₂′ − y₁′y₂.', solution:`<p>W(t) = y₁y₂′ − y₁′y₂ = ${R.kind==='real'?`(${R.r2} − ${fsp(R.r1)})e<sup>${R.r1+R.r2}t</sup>`:R.kind==='rep'?`e<sup>${2*R.r}t</sup>`:`${R.be}e<sup>${2*R.al}t</sup>`}. At t = ${dn(t0)}: ${exact?val:val.toFixed(4)} ≠ 0, so {y₁, y₂} is a fundamental set.</p>`, _d:{fns:H.f, t0} };
}),
];

// ================================================================ 54-13  Nagle 9.1, 9.4–9.6
function expm2(P, D, Pi, t){ // P diag(e^{D t}) P^{-1}, floats
  const n = P.length; const E = D.map(d=>Math.exp(d*t));
  return P.map((row,i)=>Array.from({length:n},(_,j)=>row.reduce((s,p,k)=>s+p*E[k]*Pi[k][j].toNum(),0)));
}
const mvF = (A,v)=>A.map(row=>row.reduce((s,a,k)=>s+a*v[k],0));
G['54-13'] = [
mk('54-13-convert','54-13',0,r=>{
  const lead = r.pick([1,1,2]); const co = [r.int(-5,5), r.int(-5,5), r.int(-5,5)]; need(co.some(x=>x));
  const A = [[F0,F1,F0],[F0,F0,F1],[fr(-co[2],lead), fr(-co[1],lead), fr(-co[0],lead)]];
  return { prompt:`<p>Convert ${lin([lead,...co],['y‴','y″','y′','y'])} = 0 to a first-order system x′ = Ax with x₁ = y, x₂ = y′, x₃ = y″. Enter A row by row (9 entries).</p>`, kind:'list', answer: ansL(A.flat()),
    hint:'x₁′ = x₂, x₂′ = x₃, and x₃′ = y‴ solved from the equation (divide by the leading coefficient!).',
    solution:`<p>x₁′ = x₂, x₂′ = x₃, x₃′ = y‴ = ${lin([fr(-co[2],lead),fr(-co[1],lead),fr(-co[0],lead)],['x₁','x₂','x₃'])}. So A = ${mat(A)} (companion matrix).</p>`, _d:{lead, co} };
}),
mk('54-13-convert-system','54-13',0,r=>{
  const p = r.int(-4,4), q = rnz(r,-4,4), s = r.int(-4,4), u = rnz(r,-4,4), e = r.int(-3,3), f = r.int(-3,3);
  // x'' = p x + q y + e x' ;  y'' = u x + s y + f y'
  const A = [[0,1,0,0],[p,e,q,0],[0,0,0,1],[u,0,s,f]];
  return { prompt:`<p>Write the coupled system x″ = ${lin([p,e,q],['x','x′','y'])}, &nbsp; y″ = ${lin([u,s,f],['x','y','y′'])} as a first-order system z′ = Az with z = (x, x′, y, y′). Enter A row by row (16 entries).</p>`, kind:'list', answer: A.flat(),
    hint:'Introduce z₁ = x, z₂ = x′, z₃ = y, z₄ = y′; then z₁′ = z₂, z₃′ = z₄, and z₂′, z₄′ come from the equations.',
    solution:`<p>z₁′ = z₂; z₂′ = x″ = ${lin([p,e,q],['z₁','z₂','z₃'])}; z₃′ = z₄; z₄′ = y″ = ${lin([u,s,f],['z₁','z₃','z₄'])}. A = ${mat(A)}.</p>`, _d:{p,q,s,u,e,f} };
}),
mk('54-13-wronskian','54-13',1,r=>{
  const {A,P,D} = diagMat(r,2,{amax:10}); const v1 = P.map(x=>x[0]), v2 = P.map(x=>x[1]); const t0 = r.pick([0,0,1,0.5,-1]);
  const dv = det(P).n; const W = dv*Math.exp((D[0]+D[1])*t0); need(Math.abs(W)<1e6);
  const ex = Number.isInteger(W);
  return { prompt:`<p>x₁(t) = ${expS(D[0])||''}${tup(v1)} and x₂(t) = ${expS(D[1])||''}${tup(v2)} are solutions of x′ = Ax for A = ${mat(A)}. Compute their Wronskian W(t) = det[x₁(t) x₂(t)] at t = ${dn(t0)}${ex?'':' (to 3 decimal places)'}.</p>`, kind:'num', answer: ex?W:r6(W),
    hint:'W(t) = det[x₁ x₂] = e^{(λ₁+λ₂)t}·det[v₁ v₂]. Nonzero ⇒ fundamental set.',
    solution:`<p>W(t) = e<sup>${D[0]+D[1]}t</sup>·det${mat(P)} = ${dv}e<sup>${D[0]+D[1]}t</sup>; at t = ${dn(t0)}: ${ex?W:W.toFixed(4)}. Never zero ⇒ x₁, x₂ form a fundamental set (fundamental matrix X(t) = [x₁ x₂]).</p>`, _d:{v1,v2,l:D,t0} };
}),
mk('54-13-verify','54-13',1,r=>{
  const {A,P,D} = diagMat(r,2,{amax:10}); const kind = r.pick(['true','true','swap','wrongr']); const j = r.int(0,1);
  let lam = D[j], v = P.map(x=>x[j]*(r.bool()?1:-1));
  if(kind==='swap') lam = D[1-j]; if(kind==='wrongr'){ lam = D[j] + r.pick([1,-1,2]); need(!D.includes(lam)); }
  const Av = imv(A,v); const truth = Av.every((x,i)=>x===lam*v[i]);
  return { prompt:`<p>True or false: x(t) = ${expS(lam)||''}${tup(v)} is a solution of x′ = Ax, A = ${mat(A)}.</p>`, kind:'tf', answer: truth,
    hint:'x = e^{λt}v solves x′ = Ax ⇔ λe^{λt}v = e^{λt}Av ⇔ Av = λv.',
    solution:`<p>x′ = ${fs(lam)}e<sup>${fs(lam)}t</sup>v and Ax = e<sup>${fs(lam)}t</sup>Av with Av = ${tup(Av)}, while ${fs(lam)}v = ${tup(v.map(x=>lam*x))}. ${truth?'Equal ⇒ TRUE.':'Not equal ⇒ FALSE (the eigenvalue and eigenvector must match).'}</p>`, _d:{A,lam,v} };
}),
mk('54-13-ivp-coef','54-13',2,r=>{
  const {A,P,D} = diagMat(r,2,{amax:10}); const s = [rnz(r,-2,2), rnz(r,-2,2)]; const V = P.map(row=>row.map((x,j)=>x*s[j]));
  const c = [rnz(r,-3,3), r.int(-3,3)]; const x0 = imv(V,c);
  return { prompt:`<p>A = ${mat(A)} has eigenvalues ${fs(D[0])}, ${fs(D[1])} with eigenvectors v₁ = ${tup(V.map(x=>x[0]))}, v₂ = ${tup(V.map(x=>x[1]))}. The solution of x′ = Ax, x(0) = ${tup(x0)} is x(t) = c₁${expS(D[0])||''}v₁ + c₂${expS(D[1])||''}v₂. Find c₁, c₂.</p>`, kind:'list', answer:c,
    hint:'At t = 0 the exponentials are 1: solve c₁v₁ + c₂v₂ = x(0).', solution:`<p>At t = 0 every exponential equals 1, so c₁v₁ + c₂v₂ = x(0): the system [v₁ v₂ | x(0)] = ${aug(V,x0)}. Solving: ${solveWork(V,x0,c,'c')} ⇒ c₁ = ${fs(c[0])}, c₂ = ${fs(c[1])}.</p>`, _d:{A,V,l:D,x0} };
}),
mk('54-13-ivp-value','54-13',2,r=>{
  const n = r.int(2,3); const {A,P,D,Pi} = diagMat(r,n,{vals:[-3,-2,-1,1,2],amax:10}); const x0 = rvec(r,n,-3,3); need(x0.some(x=>x));
  const t1 = r.pick([0.5,1]); const X = expm2(P,D,inv(P),t1); const xt = mvF(X,x0); const k = r.int(0,n-1); need(Math.abs(xt[k])<1e5);
  const c = fmv(inv(P),x0);
  return { prompt:`<p>Solve x′ = Ax, x(0) = ${tup(x0)}, where A = ${mat(A)} (eigenvalues ${D.slice().sort((a,b)=>a-b).map(fs).join(', ')}). Give component ${k+1} of x(${t1}) to 3 decimal places.</p>`, kind:'num', answer: r6(xt[k]),
    hint:'Find an eigenvector for each eigenvalue, write x(0) = Σcᵢvᵢ, then x(t) = Σcᵢe^{λᵢt}vᵢ.',
    solution:`<p>Eigenvectors (columns of P = ${mat(P)}) for λ = ${D.map(fs).join(', ')}. x(0) = ${c.map((ci,i)=>fsp(ci)+'v'+sub(i+1)).join(' + ')}. So x(t) = ${c.map((ci,i)=>fsp(ci)+'e<sup>'+fs(D[i])+'t</sup>v'+sub(i+1)).join(' + ')}; at t = ${t1}, component ${k+1} ≈ ${dn(xt[k].toFixed(4))}.</p>`, _d:{A,x0,t1,k} };
}),
mk('54-13-repeated-full','54-13',3,r=>{
  const [l,m] = r.sample([-2,-1,1,2],2); const {A,P} = diagMat(r,3,{D:[l,l,m],amax:12}); const x0 = rvec(r,3,-3,3); need(x0.some(x=>x));
  const t1 = r.pick([0.5,1]); const xt = mvF(expm2(P,[l,l,m],inv(P),t1),x0); const k = r.int(0,2);
  const Ml = A.map((row,i)=>row.map((x,j)=>x-(i===j?l:0)));
  return { prompt:`<p>A = ${mat(A)} has a double eigenvalue λ = ${fs(l)} and a simple eigenvalue ${fs(m)}. Solve x′ = Ax, x(0) = ${tup(x0)}, and give component ${k+1} of x(${t1}) to 3 decimal places.</p>`, kind:'num', answer: r6(xt[k]),
    hint:'Check dim Nul(A − λI): if it is 2 you get two independent eigenvectors and x = c₁e^{λt}v₁ + c₂e^{λt}v₂ + c₃e^{μt}v₃ — no t·e^{λt} terms needed.',
    solution:`<p>A − ${fsp(l)}I = ${mat(Ml)} has rank 1 ⇒ eigenspace for ${fs(l)} is 2-dimensional (full). Eigenvectors v₁, v₂ (for ${fs(l)}) and v₃ (for ${fs(m)}) are the columns of P = ${mat(P)}. Solve Pc = x(0): ${solveWork(P,x0,fmv(inv(P),x0),'c')}. So x(t) = ${fmv(inv(P),x0).map((ci,i)=>fsp(ci)+'e<sup>'+fs(i<2?l:m)+'t</sup>v'+sub(i+1)).join(' + ')} (no t·e<sup>λt</sup> terms: the eigenspace is full). Component ${k+1} at t = ${t1}: ${fmv(inv(P),x0).map((ci,i)=>fsp(ci)+'·e<sup>'+dn(((i<2?l:m)*t1).toString())+'</sup>·('+fs(P[k][i])+')').join(' + ')} ≈ ${dn(xt[k].toFixed(4))}.</p>`, _d:{A,x0,t1,k} };
}),
mk('54-13-repeated-tf','54-13',3,r=>{
  const jordan = r.bool(); const [l,m] = r.sample([-2,-1,1,2,3],2); const {A} = diagMat(r,3,{D:[l,l,m],jordan,amax:12});
  return { prompt:`<p>A = ${mat(A)} has characteristic polynomial −(${lin([1,-l],['λ',''])})²(${lin([1,-m],['λ',''])}). True or false: every solution of x′ = Ax has the form x = c₁${expS(l)}v₁ + c₂${expS(l)}v₂ + c₃${expS(m)}v₃ with v₁, v₂, v₃ eigenvectors (no t·${expS(l)} terms).</p>`, kind:'tf', answer: !jordan,
    hint:'This works exactly when the eigenspace of the double eigenvalue is 2-dimensional (a full set of eigenvectors).',
    solution:`<p>rank(A − ${fsp(l)}I) = ${jordan?2:1} ⇒ eigenspace dimension ${jordan?1:2}. ${jordan?'Only one eigenvector for λ = '+fs(l)+' ⇒ a generalized eigenvector and a t·e^{λt} term are needed. FALSE.':'Two independent eigenvectors ⇒ the pure-exponential form gives a fundamental set. TRUE.'}</p>`, _d:{A,l} };
}),
mk('54-13-complex-value','54-13',4,r=>{
  const al = r.int(-2,1), be = r.int(1,3); const P = randUnimod(r,2,3); const Pi = inv(P).map(x=>x.map(y=>y.n));
  const A = imul(imul(P,[[al,-be],[be,al]]),Pi); need(maxAbs(A)<=12);
  const x0 = rvec(r,2,-3,3); need(x0.some(x=>x)); const t1 = r.pick([0.5,1]); const k = r.int(0,1);
  const ct = Math.cos(be*t1), st = Math.sin(be*t1), ea = Math.exp(al*t1); const E = [[ea*ct,-ea*st],[ea*st,ea*ct]];
  const y0 = imv(Pi,x0); const yt = mvF(E,y0); const xval = mvF(P,yt);
  return { prompt:`<p>Solve x′ = Ax, x(0) = ${tup(x0)}, where A = ${mat(A)} (eigenvalues ${fs(al)} ± ${be===1?'':be}i). Give component ${k+1} of x(${t1}) to 3 decimal places.</p>`, kind:'num', answer: r6(xval[k]),
    hint:'Take an eigenvector v = a + ib for λ = α + iβ; the real solutions are e^{αt}(a cos βt − b sin βt) and e^{αt}(a sin βt + b cos βt). Fit x(0).',
    solution:`<p>Real fundamental solutions come from Re and Im of e<sup>(${cxS(al,be)})t</sup>v. Equivalently A = PCP⁻¹ with P = ${mat(P)}, C = ${mat([[al,-be],[be,al]])}, and e<sup>Ct</sup> = e<sup>${al}t</sup>[cos ${be}t, −sin ${be}t; sin ${be}t, cos ${be}t]. x(t) = P e<sup>Ct</sup>P⁻¹x(0). Here P⁻¹x(0) = ${tup(y0)}; at t = ${t1}: e<sup>${dn((al*t1).toString())}</sup> = ${d5(ea)}, cos(${dn((be*t1).toString())}) = ${d5(ct)}, sin(${dn((be*t1).toString())}) = ${d5(st)}, so e<sup>Ct</sup>P⁻¹x(0) = (${yt.map(d5).join(', ')}) and x(${t1}) = P·(that) = (${xval.map(d5).join(', ')}). Component ${k+1} ≈ ${dn(xval[k].toFixed(4))}.</p>`, _d:{A,x0,t1,k} };
}),
mk('54-13-complex-real','54-13',4,r=>{
  const al = r.int(-2,2), be = r.int(1,3); const P = randUnimod(r,2,3); const Pi = inv(P).map(x=>x.map(y=>y.n));
  const A = imul(imul(P,[[al,-be],[be,al]]),Pi); need(maxAbs(A)<=12 && A[0][1]!==0);
  // eigenvector (1, w) for λ = α + iβ : (a11 − λ) + a12 w = 0 ⇒ w = (λ − a11)/a12
  const wr = fr(al-A[0][0], A[0][1]), wi = fr(be, A[0][1]);
  const t1 = r.pick([0.5,1]); const comp = 1;
  const x1 = t => [Math.exp(al*t)*Math.cos(be*t), Math.exp(al*t)*(wr.toNum()*Math.cos(be*t)-wi.toNum()*Math.sin(be*t))];
  const val = x1(t1)[comp];
  return { prompt:`<p>For A = ${mat(A)} take the eigenvalue λ = ${cxS(al,be)} and its eigenvector of the form v = (1, w). Let x₁(t) = Re(e<sup>λt</sup>v), a real solution of x′ = Ax. Give component ${comp+1} of x₁(${t1}) to 3 decimal places.</p>`, kind:'num', answer: r6(val),
    hint:'First row of (A − λI)v = 0 gives w. Then e^{λt}v = e^{αt}(cos βt + i sin βt)(1, w); take the real part.',
    solution:`<p>(${fs(A[0][0])} − λ)·1 + ${fsp(A[0][1])}w = 0 ⇒ w = (λ − ${fsp(A[0][0])})/${fsp(A[0][1])} = ${fs(wr)} + ${fsp(wi)}i. Re(e<sup>λt</sup>v) = ${expS(al)}(cos ${be}t, ${fs(wr)}cos ${be}t − ${fsp(wi)}sin ${be}t). At t = ${t1}: component ${comp+1} ≈ ${dn(val.toFixed(4))}.</p>`, _d:{A,al,be,t1,comp} };
}),
mk('54-13-long-term','54-13',5,r=>{
  const cls = r.pick(['saddle','sink','source','spsink','spsource','center']); let A;
  if(['saddle','sink','source'].includes(cls)){ const vals = cls==='saddle'?[r.pick([-3,-2,-1]), r.pick([1,2,3])] : cls==='sink'? r.sample([-4,-3,-2,-1],2) : r.sample([1,2,3,4],2); A = diagMat(r,2,{D:vals,amax:12}).A; }
  else { const al = cls==='spsink'?r.int(-3,-1):cls==='spsource'?r.int(1,3):0; const be = r.int(1,3); const P = randUnimod(r,2,3); const Pi = inv(P).map(x=>x.map(y=>y.n)); A = imul(imul(P,[[al,-be],[be,al]]),Pi); need(maxAbs(A)<=12); }
  const L = { saddle:'Saddle point (unstable; most solutions blow up)', sink:'Nodal sink (all solutions → 0, no spiraling)', source:'Nodal source (all nonzero solutions blow up, no spiraling)', spsink:'Spiral sink (solutions spiral into 0)', spsource:'Spiral source (solutions spiral outward)', center:'Center (closed orbits)' };
  const o = mc(r, L[cls], r.sample(Object.values(L).filter(x=>x!==L[cls]),4));
  const tr = A[0][0]+A[1][1], dt = A[0][0]*A[1][1]-A[0][1]*A[1][0];
  return { prompt:`<p>Classify the origin for x′ = Ax, A = ${mat(A)}.</p>`, kind:'mc', ...o,
    hint:'Eigenvalues from λ² − (tr)λ + det = 0. Real opposite signs → saddle; real same sign → node; complex → spiral (Re λ ≠ 0) or center (Re λ = 0).',
    solution:`<p>trace = ${tr}, det = ${dt}, discriminant = ${tr*tr-4*dt}. ${tr*tr-4*dt>=0?'Real eigenvalues '+((tr+Math.sqrt(tr*tr-4*dt))/2)+', '+((tr-Math.sqrt(tr*tr-4*dt))/2):'Complex eigenvalues with real part '+fs(fr(tr,2))}. ⇒ ${L[cls]}.</p>`, _d:{A, cls, label:L[cls]} };
}),
mk('54-13-decay','54-13',5,r=>{
  const ln = r.pick([-3,-2,-1]), lp = r.pick([1,2,3]); const {A,P} = diagMat(r,2,{D:[ln,lp],amax:12});
  const v = P.map(x=>x[0]); need(v[0]!==0); const h = fr(v[1],v[0]);
  return { prompt:`<p>For x′ = Ax with A = ${mat(A)} (eigenvalues ${fs(ln)} and ${fs(lp)}), find h such that the solution with x(0) = (1, h) tends to 0 as t → ∞.</p>`, kind:'num', answer: ans(h),
    hint:'x(t) = c₁e^{λ₁t}v₁ + c₂e^{λ₂t}v₂ → 0 only if the coefficient of the growing mode is 0, i.e. x(0) lies on the eigenvector line of the NEGATIVE eigenvalue.',
    solution:`<p>Eigenvector for λ = ${ln}: (A − ${fsp(ln)}I)v = 0 ⇒ v ∥ ${tup(v)}. x(0) = (1, h) must be a multiple of it: h = ${fs(v[1])}/${fsp(v[0])} = ${fs(h)}. Then x(t) = e<sup>${ln}t</sup>(1, h) → 0; any other h excites the e<sup>${lp}t</sup> mode (saddle).</p>`, _d:{A, ln} };
}),
];

// ================================================================ 54-14  Nagle 10.3–10.4  (f ~ a₀/2 + Σ aₙcos(nπx/L) + bₙsin(nπx/L))
// piecewise quadratic pieces: {x0,x1, c:[q,m,r]} meaning q + m x + r x² on (x0,x1)
function pieceInt(p, w, kind){ // ∫_{x0}^{x1} f(x)·cos(wx) or sin(wx) or 1
  const [q,m,rr] = [p.c[0]||0, p.c[1]||0, p.c[2]||0];
  const F_ = x => { if(kind==='one') return q*x + m*x*x/2 + rr*x*x*x/3;
    const s = Math.sin(w*x), c = Math.cos(w*x);
    if(kind==='cos') return (q+m*x+rr*x*x)*s/w + (m+2*rr*x)*c/(w*w) - 2*rr*s/(w*w*w);
    return -(q+m*x+rr*x*x)*c/w + (m+2*rr*x)*s/(w*w) + 2*rr*c/(w*w*w); };
  return F_(p.x1) - F_(p.x0);
}
function fourierCoef(pieces, L, which, n){ // which: 'a0' | 'a' | 'b'
  const w = n*Math.PI/L; let s = 0;
  for(const p of pieces) s += pieceInt(p, w, which==='a0'?'one':which==='a'?'cos':'sin');
  return s/L;
}
function wS(n,L){ if(L===Math.PI) return String(n); if(L===1) return (n===1?'':n)+'π'; const g=gcd(n,L); const a=n/g, b=L/g; return (a===1?'':a)+'π'+(b===1?'':'/'+b); }
function d5(x){ const v = Math.abs(x)<5e-7?0:x; return dn(v.toFixed(5)); }
function pieceWork(p, n, L, kind){ // shows the antiderivative and its evaluation for one piece
  const w = n*Math.PI/L, m = p.c[1]||0, rr = p.c[2]||0, f = pieceS(p), om = wS(n,L);
  const val = pieceInt(p, w, kind);
  const Fv = x => pieceInt({x0:0,x1:x,c:p.c}, w, kind);
  let A;
  if(kind==='one') A = poly([0, p.c[0]||0, F.of(m).div(2), F.of(rr).div(3)].map(F.of), 'x');
  else {
    const t1 = kind==='cos' ? `(${f})·sin(${om}x)/${om}` : `−(${f})·cos(${om}x)/${om}`;
    const t2 = (m||rr) ? (kind==='cos' ? ` + (${poly([m,2*rr],'x')})·cos(${om}x)/(${om})²` : ` + (${poly([m,2*rr],'x')})·sin(${om}x)/(${om})²`) : '';
    const t3 = rr ? (kind==='cos' ? ` − ${dn(2*rr)}·sin(${om}x)/(${om})³` : ` + ${dn(2*rr)}·cos(${om}x)/(${om})³`) : '';
    A = t1 + t2 + t3;
  }
  const trig = kind==='one' ? '' : (kind==='cos'?' cos':' sin')+'('+om+'x)';
  return { val, html:`∫ from ${xS(p.x0,L)} to ${xS(p.x1,L)} of (${f})${trig} dx: antiderivative ${A}; value ${d5(Fv(p.x1))} − (${d5(Fv(p.x0))}) = ${d5(val)}` };
}
function coefWork(pieces, L, which, n, factor){ // factor: '1/L' (full) or '2/L' (half-range)
  const kind = which==='a0'?'one':(which==='a'||which==='cos')?'cos':'sin';
  const rows = pieces.map(p=>pieceWork(p, n||1, L, kind));
  const tot = rows.reduce((s,x)=>s+x.val,0);
  return { tot, html:'<ul>'+rows.map(x=>'<li>'+x.html+'</li>').join('')+'</ul><p>Sum of the pieces = '+d5(tot)+'; multiply by '+factor.replace('L',Ls(L))+'.</p>' };
}
function kA(j,L){ if(L===Math.PI) return (j===1?'':j)+'x'; if(j%L===0) return (j/L===1?'':j/L)+'πx'; return (j===1?'':j)+'πx/'+L; }
function nA(L){ return L===Math.PI?'nx':L===1?'nπx':'nπx/'+L; }
function Ls(L){ return L===Math.PI ? 'π' : fs(L); }
function xS(v, L){ // display a breakpoint value
  if(L!==Math.PI) return fs(new F(Math.round(v*4),4));
  const k = Math.round(v/Math.PI*2); return k===0?'0':k===2?'π':k===-2?'−π':k===1?'π/2':k===-1?'−π/2':fs(fr(k,2))+'π';
}
function pieceS(p){ return poly(p.c.map(x=>x||0),'x'); }
function pwS(pieces, L){ return '<table class="mat" style="border:none">'+pieces.map(p=>`<tr><td style="text-align:left">${pieceS(p)}</td><td style="text-align:left">, &nbsp;${xS(p.x0,L)} &lt; x &lt; ${xS(p.x1,L)}</td></tr>`).join('')+'</table>'; }
const pEv = (p,x)=>(p.c[0]||0)+(p.c[1]||0)*x+(p.c[2]||0)*x*x;
function randPieces(r, L, opts){
  opts = opts||{}; const cuts = r.pick(opts.halfOnly?[[0,L]]:[[-L,0,L],[-L,0,L],[-L,-L/2,L/2,L],[-L,L/2,L]]);
  const pieces = []; for(let i=0;i+1<cuts.length;i++){ const kind = r.pick(opts.const?['c']:['c','c','lin']); pieces.push({x0:cuts[i], x1:cuts[i+1], c: kind==='c'?[r.int(-4,4)]:[r.int(-3,3), rnz(r,-2,2)]}); }
  return pieces;
}
G['54-14'] = [
mk('54-14-fs-coef','54-14',0,r=>{
  const L = r.pick([Math.PI, 1, 2]); const pieces = randPieces(r,L); need(pieces.some(p=>p.c.some(x=>x)));
  const which = r.pick(['a0','a','b','b','a']); const n = which==='a0'?0:r.int(1,5);
  const v = fourierCoef(pieces,L,which,n); need(Math.abs(v)>1e-9 || r.int(0,4)===0);
  const nm = which==='a0'?'a₀':(which==='a'?'a':'b')+sub(n);
  return { prompt:`<p>Let f be defined on [−${Ls(L)}, ${Ls(L)}] by</p>f(x) = ${pwS(pieces,L)}<p>with Fourier series a₀/2 + Σ [aₙcos(${nA(L)}) + bₙsin(${nA(L)})]. Find ${nm} to 3 decimal places.</p>`, kind:'num', answer: Math.abs(v)<1e-9?0:r6(v),
    hint:`aₙ = (1/L)∫₋L^L f(x)cos(nπx/L)dx, bₙ = (1/L)∫₋L^L f(x)sin(nπx/L)dx, a₀ = (1/L)∫₋L^L f(x)dx — split the integral at the breakpoints.`,
    solution:(()=>{ const W=coefWork(pieces,L,which,n,'1/L'); return `<p>${nm} = (1/${Ls(L)})·[${pieces.map(p=>'∫'+'('+xS(p.x0,L)+' to '+xS(p.x1,L)+') ('+pieceS(p)+')'+(which==='a0'?'':which==='a'?' cos('+kA(n,L)+')':' sin('+kA(n,L)+')')+' dx').join(' + ')}]. Integrate each piece (by parts for the linear pieces):</p>${W.html}<p>${nm} = (1/${Ls(L)})·(${d5(W.tot)}) ≈ ${dn(v.toFixed(5))}.</p>`; })(), _d:{L,pieces,which,n} };
}),
mk('54-14-fs-poly','54-14',0,r=>{
  const L = r.pick([Math.PI,1,2]); const c = [r.int(-3,3), r.int(-3,3), rnz(r,-2,2)]; const pieces = [{x0:-L,x1:L,c}];
  const which = r.pick(['a','b','a0']); const n = which==='a0'?0:r.int(1,4); if(which==='b') need(c[1]!==0);
  const v = fourierCoef(pieces,L,which,n); const nm = which==='a0'?'a₀':(which==='a'?'a':'b')+sub(n);
  return { prompt:`<p>Find ${nm} (to 3 decimal places) in the Fourier series a₀/2 + Σ [aₙcos(${nA(L)}) + bₙsin(${nA(L)})] of f(x) = ${pieceS(pieces[0])} on [−${Ls(L)}, ${Ls(L)}].</p>`, kind:'num', answer: r6(v),
    hint:'Split f into even part (constant and x² terms → only aₙ) and odd part (x term → only bₙ). Integrate by parts (twice for x²).',
    solution:`<p>Even part ${poly([c[0],0,c[2]],'x')} contributes to a's; odd part ${poly([0,c[1]],'x')} to b's. Useful formulas on [−L, L]: for x², aₙ = 4L²(−1)ⁿ/(n²π²), a₀ = 2L²/3; for x, bₙ = 2L(−1)ⁿ⁺¹/(nπ); constants only affect a₀. With L = ${Ls(L)}${which==='a0'?'':' and n = '+n}: ${which==='a0'?`a₀ = (1/${Ls(L)})∫(${pieceS(pieces[0])})dx = ${dn(2*c[0])} + ${dn(c[2])}·(2·${Ls(L)}²/3)`:which==='a'?`aₙ comes only from ${dn(c[2])}x²: ${nm} = ${dn(c[2])}·4·${Ls(L)}²·(${dn((-1)**n)})/(${n}²π²)`:`bₙ comes only from ${dn(c[1])}x: ${nm} = ${dn(c[1])}·2·${Ls(L)}·(${dn((-1)**(n+1))})/(${n}π)`} ≈ ${dn(v.toFixed(5))}.</p>`, _d:{L,pieces,which,n} };
}),
mk('54-14-even-odd','54-14',1,r=>{
  const k = r.int(1,3), c = rnz(r,-3,3), A = rnz(r,-3,3);
  const POOL = [
    {t:`f(x) = x³ ${c<0?'+':'−'} ${Math.abs(c)===1?'':Math.abs(c)}x`, f:x=>x**3-c*x, cls:'odd'},
    {t:`f(x) = |x| ${c<0?'−':'+'} ${Math.abs(c)}`, f:x=>Math.abs(x)+c, cls:'even'},
    {t:`f(x) = x² sin(${k===1?'':k}x)`, f:x=>x*x*Math.sin(k*x), cls:'odd'},
    {t:`f(x) = x cos(${k===1?'':k}x)`, f:x=>x*Math.cos(k*x), cls:'odd'},
    {t:`f(x) = x|x|`, f:x=>x*Math.abs(x), cls:'odd'},
    {t:`f(x) = x² ${c<0?'−':'+'} ${Math.abs(c)===1?'':Math.abs(c)}x`, f:x=>x*x+c*x, cls:'both'},
    {t:`f(x) = e<sup>x</sup>`, f:x=>Math.exp(x), cls:'both'},
    {t:`f(x) = ${fs(A)} for −π &lt; x &lt; 0, ${fs(-A)} for 0 &lt; x &lt; π`, f:x=>x<0?A:-A, cls:'odd'},
    {t:`f(x) = ${fs(A)} for −π &lt; x &lt; 0, x for 0 &lt; x &lt; π`, f:x=>x<0?A:x, cls:'both'},
    {t:`f(x) = x sin(${k===1?'':k}x) ${c<0?'−':'+'} ${Math.abs(c)}`, f:x=>x*Math.sin(k*x)+c, cls:'even'},
    {t:`f(x) = cos²(${k===1?'':k}x)`, f:x=>Math.cos(k*x)**2, cls:'even'},
  ];
  const P = r.pick(POOL);
  const Lb = { odd:'Only sine terms (a₀ and every aₙ are 0)', even:'Only cosine terms and a₀/2 (every bₙ is 0)', both:'Both sine and cosine terms appear', zero:'No terms at all: every coefficient is 0' };
  const o = mc(r, Lb[P.cls], Object.values(Lb).filter(x=>x!==Lb[P.cls]));
  return { prompt:`<p>Without computing any integrals, describe the Fourier series of ${P.t} on [−π, π].</p>`, kind:'mc', ...o,
    hint:'Odd f ⇒ aₙ = 0 (all n, including a₀). Even f ⇒ bₙ = 0. Check f(−x) against f(x) and −f(x).',
    solution:`<p>f(−x) ${P.cls==='odd'?'= −f(x): f is odd, so f·cos is odd and integrates to 0 ⇒ sine series':P.cls==='even'?'= f(x): f is even, so f·sin is odd and integrates to 0 ⇒ cosine series (plus a₀/2)':'is neither f(x) nor −f(x): f is neither even nor odd, so both kinds of terms appear'}. ${Lb[P.cls]}.</p>`, _d:{f:P.f, cls:P.cls, label:Lb[P.cls]} };
}),
mk('54-14-symmetry-coef','54-14',1,r=>{
  const L = r.pick([Math.PI,1,2]); const sym = r.pick(['odd','even']); const A = rnz(r,-4,4), m = rnz(r,-3,3), q = r.int(-3,3);
  let pieces;
  if(sym==='odd'){ if(r.bool()) pieces = [{x0:-L,x1:0,c:[-A]},{x0:0,x1:L,c:[A]}]; else { need(q!==0); pieces = [{x0:-L,x1:0,c:[-q, m]},{x0:0,x1:L,c:[q, m]}]; } }
  else pieces = r.bool() ? [{x0:-L,x1:0,c:[q,-m]},{x0:0,x1:L,c:[q,m]}] : [{x0:-L,x1:-L/2,c:[0]},{x0:-L/2,x1:L/2,c:[A]},{x0:L/2,x1:L,c:[0]}];
  const live = sym==='odd'?'b':'a'; const which = r.float()<0.82 ? live : (live==='a'?'b':'a');
  let n = r.int(1,5); if(which===live){ const ns = r.shuffle([1,2,3,4,5]).filter(k=>Math.abs(fourierCoef(pieces,L,which,k))>1e-9); need(ns.length>0); n = ns[0]; }
  const v = fourierCoef(pieces,L,which,n);
  const nm = (which==='a'?'a':'b')+sub(n); const zero = Math.abs(v)<1e-9;
  return { prompt:`<p>f(x) = </p>${pwS(pieces,L)}<p>on [−${Ls(L)}, ${Ls(L)}]. Find the Fourier coefficient ${nm} (to 3 decimal places; it may be 0).</p>`, kind:'num', answer: zero?0:r6(v),
    hint:'Check symmetry first: odd f ⇒ aₙ = 0 and bₙ = (2/L)∫₀^L f sin; even f ⇒ bₙ = 0 and aₙ = (2/L)∫₀^L f cos.',
    solution:(()=>{ const half = pieces.map(p=>({x0:Math.max(p.x0,0),x1:p.x1,c:p.c})).filter(p=>p.x1>p.x0+1e-12); const W = zero?null:coefWork(half,L,which,n,'2/L');
      return `<p>Check f(−x): ${sym==='odd'?'f(−x) = −f(x), so f is odd':'f(−x) = f(x), so f is even'}. ${zero?`Then f(x)${which==='a'?'cos':'sin'}(${kA(n,L)}) is ${sym==='odd'?'odd·even':'even·odd'} = odd, so its integral over [−${Ls(L)}, ${Ls(L)}] is 0: ${nm} = 0.`:`Then the integrand f(x)${which==='a'?'cos':'sin'}(${kA(n,L)}) is even, so ${nm} = (2/${Ls(L)})∫₀^${Ls(L)} f(x)${which==='a'?'cos':'sin'}(${kA(n,L)})dx. On [0, ${Ls(L)}]:</p>${W.html}<p>${nm} = (2/${Ls(L)})·(${d5(W.tot)}) ≈ ${dn(v.toFixed(5))}.`}</p>`; })(), _d:{L,pieces,which,n} };
}),
mk('54-14-converge','54-14',2,r=>{
  const L = r.pick([1,2,3,4]); const pieces = randPieces(r,L); need(pieces.some(p=>p.c.some(x=>x)));
  const bps = [...new Set(pieces.flatMap(p=>[p.x0,p.x1]))];
  const kind = r.pick(['jump','end','end','interior']);
  let x0; if(kind==='jump'){ const inner = bps.filter(b=>b>-L&&b<L); x0 = r.pick(inner); } else if(kind==='end') x0 = r.pick([-L,L]); else { const p = r.pick(pieces); x0 = (p.x0+p.x1)/2; }
  const fAt = (x,side)=>{ // one-sided limit with periodic extension
    let y = x; if(side>0 && y>=L) y -= 2*L; if(side<0 && y<=-L) y += 2*L;
    const p = pieces.find(pp=> side>0 ? (y>=pp.x0 && y<pp.x1) : (y>pp.x0 && y<=pp.x1)); return fr(Math.round(pEv(p,y)*4),4); };
  const lo = fAt(x0,-1), hi = fAt(x0,1); const val = lo.add(hi).div(2); if(kind!=='interior') need(!lo.eq(hi)); need(new Set(pieces.map(p=>p.c.join(','))).size>1);
  return { prompt:`<p>f(x) = </p>${pwS(pieces,L)}<p>on [−${L}, ${L}], extended periodically with period ${2*L}. To what value does the Fourier series of f converge at x = ${xS(x0,L)}?</p>`, kind:'num', answer: ans(val),
    hint:'At every point the series converges to [f(x⁻) + f(x⁺)]/2. At x = ±L use the periodic extension: average f(L⁻) and f(−L⁺).',
    solution:`<p>Left limit f(${xS(x0,L)}⁻) = ${fs(lo)}${Math.abs(x0)===L?' (from the '+(x0>0?'right end of the interval':'periodic copy: f(L⁻)')+')':''}, right limit f(${xS(x0,L)}⁺) = ${fs(hi)}${Math.abs(x0)===L?' (periodic extension)':''}. Average: (${fs(lo)} + ${fsp(hi)})/2 = ${fs(val)}.${lo.eq(hi)?' (f is continuous there, so it is just f(x).)':''}</p>`, _d:{L,pieces,x0} };
}),
mk('54-14-converge-ext','54-14',2,r=>{
  const L = r.pick([1,2,3,4]); const typ = r.pick(['sine','cosine']); const two = r.bool();
  const pieces = two ? [{x0:0,x1:L/2,c:[r.int(-3,3), r.int(-2,2)]},{x0:L/2,x1:L,c:[r.int(-4,4)]}] : [{x0:0,x1:L,c:[r.int(-3,3), rnz(r,-2,2)]}];
  const pts = [0, L, -L/2, L/2, -L, -L/4]; const x0 = r.pick(pts);
  const fOn = (y,side)=>{ const p = pieces.find(pp=> side>0 ? (y>=pp.x0 && y<pp.x1) : (y>pp.x0 && y<=pp.x1)); return fr(Math.round(pEv(p,y)*4),4); };
  const ext = (x,side)=>{ // odd/even extension on (−L, L), periodic 2L
    let y = x; if(side>0 && y>=L) y -= 2*L; if(side<0 && y<=-L) y += 2*L;
    if(y>0 || (y===0 && side>0)) return fOn(y,side);
    const v = fOn(-y,-side); return typ==='sine' ? v.neg() : v; };
  const lo = ext(x0,-1), hi = ext(x0,1); const val = lo.add(hi).div(2); need(!val.isZero() || r.int(0,2)===0);
  return { prompt:`<p>f is defined on [0, ${L}] by</p>${pwS(pieces,L)}<p>To what value does the <b>${typ}</b> series of f (period ${2*L}) converge at x = ${xS(x0,L)}?</p>`, kind:'num', answer: ans(val),
    hint:`The ${typ} series is the Fourier series of the ${typ==='sine'?'ODD':'EVEN'} 2L-periodic extension of f; take the average of the one-sided limits of that extension.`,
    solution:`<p>Use the ${typ==='sine'?'odd':'even'} extension f̃(−x) = ${typ==='sine'?'−':''}f(x), then extend with period ${2*L}. At x = ${xS(x0,L)}: f̃(x⁻) = ${fs(lo)}, f̃(x⁺) = ${fs(hi)}, average = ${fs(val)}.${typ==='sine'&&(x0===0||Math.abs(x0)===L)?' (A sine series always gives 0 at x = 0 and x = ±L.)':''}</p>`, _d:{L,pieces,typ,x0} };
}),
mk('54-14-half-range-coef','54-14',3,r=>{
  const L = r.pick([Math.PI,1,2]); const typ = r.pick(['cos','sin']); const two = r.bool();
  const pieces = two ? [{x0:0,x1:L/2,c:[r.int(-3,3)]},{x0:L/2,x1:L,c:[r.int(-3,3), rnz(r,-2,2)]}] : [{x0:0,x1:L,c:[r.int(-3,3), rnz(r,-2,2)]}];
  need(pieces.some(p=>p.c.some(x=>x)));
  const n = r.int(1,5); const w = n*Math.PI/L; const v = (2/L)*pieces.reduce((s,p)=>s+pieceInt(p,w,typ==='cos'?'cos':'sin'),0);
  need(Math.abs(v)>1e-9);
  const nm = (typ==='cos'?'a':'b')+sub(n);
  return { prompt:`<p>f(x) = </p>${pwS(pieces,L)}<p>on [0, ${Ls(L)}]. Find the coefficient ${nm} of its <b>${typ==='cos'?'cosine':'sine'} series</b> f ~ ${typ==='cos'?'a₀/2 + Σ aₙcos('+nA(L)+')':'Σ bₙsin('+nA(L)+')'}, to 3 decimal places.</p>`, kind:'num', answer: r6(v),
    hint:`Half-range ${typ==='cos'?'cosine':'sine'} series: ${nm.replace(/[₀-₉]/g,'')}ₙ = (2/L)∫₀^L f(x)${typ==='cos'?'cos':'sin'}(nπx/L)dx (the ${typ==='cos'?'even':'odd'} extension doubles the half-integral).`,
    solution:(()=>{ const W=coefWork(pieces,L,typ,n,'2/L'); return `<p>${nm} = (2/${Ls(L)})∫₀^${Ls(L)} f(x)${typ==='cos'?'cos':'sin'}(${kA(n,L)})dx. Split at the breakpoints and integrate by parts:</p>${W.html}<p>${nm} = (2/${Ls(L)})·(${d5(W.tot)}) ≈ ${dn(v.toFixed(5))}.</p>`; })(), _d:{L,pieces,typ,n} };
}),
mk('54-14-half-range-a0','54-14',3,r=>{
  const L = r.pick([1,2,3,4]); const two = r.bool();
  const pieces = two ? [{x0:0,x1:L/2,c:[r.int(-3,3)]},{x0:L/2,x1:L,c:[r.int(-3,3), rnz(r,-2,2)]}] : [{x0:0,x1:L,c:[r.int(-3,3), rnz(r,-2,2)]}];
  // a0/2 = (1/L)∫0^L f  — exact
  let I = F0; for(const p of pieces){ const P_ = x=>F.of(p.c[0]||0).mul(x).add(F.of(p.c[1]||0).mul(x).mul(x).div(2)); I = I.add(P_(fr(Math.round(p.x1*2),2)).sub(P_(fr(Math.round(p.x0*2),2)))); }
  const val = I.div(L);
  return { prompt:`<p>f(x) = </p>${pwS(pieces,L)}<p>on [0, ${L}]. In its cosine series a₀/2 + Σ aₙcos(${nA(L)}), find the constant term a₀/2.</p>`, kind:'num', answer: ans(val),
    hint:'a₀ = (2/L)∫₀^L f(x)dx, so a₀/2 is the average value of f on [0, L].',
    solution:`<p>∫₀^${L} f(x)dx = ${fs(I)}, so a₀ = (2/${L})·${fsp(I)} = ${fs(I.mul(2).div(L))} and a₀/2 = ${fs(val)} (the average of f).</p>`, _d:{L,pieces} };
}),
mk('54-14-numeric-series','54-14',4,r=>{
  const fam = r.pick(['x2end','x2zero','abs','x','step']); const k = r.pick([1,2,3,4,6,8]);
  let series, point, target, termF, start=1, exact, steps;
  if(fam==='x2end'){ series='x² = π²/3 + 4 Σ<sub>n≥1</sub> (−1)ⁿ cos(nx)/n² on [−π, π]'; point='x = π'; termF=n=>k/(n*n); target=`Σ<sub>n=1</sub><sup>∞</sup> ${k}/n²`; exact=k*Math.PI**2/6; steps=`At x = π: π² = π²/3 + 4Σ(−1)ⁿ(−1)ⁿ/n² = π²/3 + 4Σ1/n² ⇒ Σ1/n² = π²/6`; }
  else if(fam==='x2zero'){ series='x² = π²/3 + 4 Σ<sub>n≥1</sub> (−1)ⁿ cos(nx)/n² on [−π, π]'; point='x = 0'; termF=n=>k*(n%2?1:-1)/(n*n); target=`Σ<sub>n=1</sub><sup>∞</sup> ${k===1?'':k}(−1)ⁿ⁺¹/n²`; exact=k*Math.PI**2/12; steps=`At x = 0: 0 = π²/3 + 4Σ(−1)ⁿ/n² ⇒ Σ(−1)ⁿ⁺¹/n² = π²/12`; }
  else if(fam==='abs'){ series='|x| = π/2 − (4/π) Σ<sub>n odd</sub> cos(nx)/n² on [−π, π]'; point='x = 0'; termF=n=>k/((2*n-1)**2); target=`Σ<sub>n=1</sub><sup>∞</sup> ${k}/(2n − 1)²`; exact=k*Math.PI**2/8; steps=`At x = 0 (f continuous): 0 = π/2 − (4/π)Σ1/(2n−1)² ⇒ Σ1/(2n−1)² = π²/8`; }
  else if(fam==='x'){ series='x = 2 Σ<sub>n≥1</sub> (−1)ⁿ⁺¹ sin(nx)/n on (−π, π)'; point='x = π/2'; termF=n=>k*((n-1)%2?-1:1)/(2*n-1); target=`Σ<sub>n=1</sub><sup>∞</sup> ${k===1?'':k}(−1)ⁿ⁺¹/(2n − 1)`; exact=k*Math.PI/4; steps=`At x = π/2: sin(nπ/2) = 0 for even n and alternates ±1 for odd n, so π/2 = 2(1 − 1/3 + 1/5 − …) ⇒ Σ(−1)ⁿ⁺¹/(2n−1) = π/4`; }
  else { series='f(x) = 0 (−π &lt; x &lt; 0), 1 (0 &lt; x &lt; π) has Fourier series 1/2 + (2/π) Σ<sub>n odd</sub> sin(nx)/n'; point='x = π/2'; termF=n=>k*((n-1)%2?-1:1)/(2*n-1); target=`Σ<sub>n=1</sub><sup>∞</sup> ${k===1?'':k}(−1)ⁿ⁺¹/(2n − 1)`; exact=k*Math.PI/4; steps=`At x = π/2 (f continuous, f = 1): 1 = 1/2 + (2/π)(1 − 1/3 + 1/5 − …) ⇒ Σ(−1)ⁿ⁺¹/(2n−1) = π/4`; }
  if(r.bool() && fam!=='x' && fam!=='step'){ start = 2; exact -= termF(1); target = target.replace('n=1','n=2'); }
  return { prompt:`<p>Given ${series}, evaluate ${target} by plugging a suitable point into the series. Give the value to 3 decimal places.</p>`, kind:'num', answer: r6(exact),
    hint:`Plug in ${point} (check that f is continuous there, or use the average at a jump), then isolate the numerical series.`,
    solution:`<p>${steps}. Multiply by ${k}${start===2?' and subtract the n = 1 term ('+fnum(termF(1))+')':''}: ${target} = ${dn(exact.toFixed(5))}.</p>`, _d:{termF, start, fam, k} };
}),
mk('54-14-orthogonality','54-14',5,r=>{
  const L = r.pick([1,2,3,Math.PI]); const kind = r.pick(['cc','ss','cs','sq']);
  const m = r.int(1,4); const n = r.bool()?m:r.int(1,4);
  let txt, val, f;
  const arg = j=>kA(j,L);
  if(kind==='cc'){ txt=`∫₋${Ls(L)}^${Ls(L)} cos(${arg(m)}) cos(${arg(n)}) dx`; val = m===n?L:0; f=x=>Math.cos(m*Math.PI*x/L)*Math.cos(n*Math.PI*x/L); }
  else if(kind==='ss'){ txt=`∫₋${Ls(L)}^${Ls(L)} sin(${arg(m)}) sin(${arg(n)}) dx`; val = m===n?L:0; f=x=>Math.sin(m*Math.PI*x/L)*Math.sin(n*Math.PI*x/L); }
  else if(kind==='cs'){ txt=`∫₋${Ls(L)}^${Ls(L)} cos(${arg(m)}) sin(${arg(n)}) dx`; val = 0; f=x=>Math.cos(m*Math.PI*x/L)*Math.sin(n*Math.PI*x/L); }
  else { const a = r.int(-3,3), b = rnz(r,-3,3), c = rnz(r,-3,3); const p = r.int(1,3); let q = r.int(1,3);
    txt=`∫₋${Ls(L)}^${Ls(L)} [${lin([a,b,c],['',`cos(${arg(p)})`,`sin(${arg(q)})`])}]² dx`; val = 2*L*a*a + L*b*b + L*c*c; f=x=>(a+b*Math.cos(p*Math.PI*x/L)+c*Math.sin(q*Math.PI*x/L))**2; }
  const isPi = L===Math.PI; need(val!==0 || r.int(0,3)===0);
  return { prompt:`<p>Evaluate ${txt}${isPi&&val!==0?' (to 3 decimal places)':''}.</p>`, kind:'num', answer: isPi?r6(val):val,
    hint:'On [−L, L]: ∫cos(mπx/L)cos(nπx/L) = ∫sin·sin = L if m = n ≥ 1, else 0; ∫cos·sin = 0 always; ∫1² = 2L. Expand squares and use these.',
    solution:(()=>{ const LL = Ls(L); let w;
      if(kind==='cc') w = m===n ? `m = n = ${m}: cos²(${arg(m)}) = ½[1 + cos(${arg(2*m)})], and the cosine integrates to 0 over whole periods, leaving ½·(2·${LL}) = ${LL}` : `m = ${m} ≠ n = ${n}: cos A cos B = ½[cos(A − B) + cos(A + B)] = ½[cos(${arg(Math.abs(m-n))}) + cos(${arg(m+n)})], and each cosine of a nonzero multiple of πx/L integrates to 0 over [−${LL}, ${LL}]: 0`;
      else if(kind==='ss') w = m===n ? `m = n = ${m}: sin²(${arg(m)}) = ½[1 − cos(${arg(2*m)})], giving ½·(2·${LL}) = ${LL}` : `m = ${m} ≠ n = ${n}: sin A sin B = ½[cos(A − B) − cos(A + B)] = ½[cos(${arg(Math.abs(m-n))}) − cos(${arg(m+n)})], each integrating to 0: 0`;
      else if(kind==='cs') w = `cos(${arg(m)})·sin(${arg(n)}) is even·odd = odd, so its integral over the symmetric interval [−${LL}, ${LL}] is 0`;
      else { const a_ = (val - 0) ; w = `expand the square: every cross term (constant·cos, constant·sin, cos·sin) integrates to 0 by orthogonality. Squared terms: ∫(const)² = 2L·(const)², ∫cos² = ∫sin² = L·(coeff)², with L = ${LL}. Sum = ${isPi?(val/Math.PI)+'π':val}`; }
      return `<p>On [−L, L] with L = ${LL}: ${w}. Value = ${isPi&&val!==0?(val/Math.PI)+'π ≈ '+val.toFixed(4):val}.</p>`; })(), _d:{f, L} };
}),
mk('54-14-orth-coef','54-14',5,r=>{
  const m = r.int(1,3), n = r.int(1,3), p = rnz(r,-3,3), q = r.int(-3,3), s = rnz(r,-3,3), u = r.int(-3,3);
  // f(x) = (p cos(mx) + q)(s sin(nx) + u) on [−π, π]
  const f = x => (p*Math.cos(m*x)+q)*(s*Math.sin(n*x)+u);
  // expand: ps cos(mx)sin(nx) + pu cos(mx) + qs sin(nx) + qu ; cos(mx)sin(nx) = [sin((n+m)x) + sin((n−m)x)]/2
  const a = new Map(), b = new Map(); const add=(M,j,v)=>M.set(j,(M.get(j)||F0).add(v));
  add(a,0,F.of(2*q*u)); add(a,m,F.of(p*u)); add(b,n,F.of(q*s)); add(b,n+m,fr(p*s,2)); if(n!==m){ const j=n-m; add(b,Math.abs(j),fr(p*s*Math.sign(j),2)); }
  const which = r.pick(['a','b','b']); const keys = [...(which==='a'?a:b).keys()].filter(j=>j>0 || which==='a'); const j = r.pick(keys.concat([r.int(1,6)]));
  const val = ((which==='a'?a:b).get(j)) || F0; need(!val.isZero() || r.int(0,2)===0);
  const nm = (which==='a'?'a':'b')+sub(j);
  return { prompt:`<p>Find the Fourier coefficient ${nm} of f(x) = (${lin([p,q],[`cos(${m===1?'':m}x)`,''])})(${lin([s,u],[`sin(${n===1?'':n}x)`,''])}) on [−π, π] (convention a₀/2 + Σ aₙcos nx + bₙsin nx).</p>`, kind:'num', answer: ans(val),
    hint:'Do not integrate: expand f into a finite trig sum using cos A sin B = [sin(A+B) − sin(A−B)]/2; by orthogonality the coefficients are read off directly (remember a₀/2 is the constant term).',
    solution:`<p>f(x) = ${fs(q*u)} + ${fsp(p*u)}cos(${m}x) + ${fsp(q*s)}sin(${n}x) + ${fsp(fr(p*s,2))}[sin(${n+m}x) + sin(${n-m}x)]. Collecting terms (sin(−kx) = −sin(kx), sin 0 = 0) and matching with a₀/2 + Σ…: ${nm} = ${fs(val)}.</p>`, _d:{f, which, j} };
}),
];

// ================================================================ additional generators (second/third setups per type)
const range = n => Array.from({length:n},(_,i)=>i);
const CONS_L = { none:'No solution (inconsistent)', unique:'Exactly one solution', inf1:'Infinitely many solutions, with 1 free variable', inf2:'Infinitely many solutions, with 2 free variables', inf3:'Infinitely many solutions, with 3 free variables'};
G['54-1'].push(
mk('54-1-consistency-echelon','54-1',1,r=>{
  const outcome = r.pick(['none','unique','inf','inf']); const n = r.int(3,4); let piv;
  if(outcome==='unique') piv = range(n);
  else if(outcome==='none'){ piv = r.sample(range(n), r.int(1,n-1)).sort((a,b)=>a-b).concat([n]); }
  else piv = r.sample(range(n), r.int(1,n-1)).sort((a,b)=>a-b);
  const m = Math.max(piv.length, r.int(3,4)); need(m<=4);
  const M = Array.from({length:m},()=>Array(n+1).fill(0));
  piv.forEach((p,i)=>{ M[i][p]=rnz(r,-4,4); for(let j=p+1;j<=n;j++) M[i][j]=r.int(-5,5); });
  const A = M.map(x=>x.slice(0,n)), b = M.map(x=>x[n]); const rkA = piv.filter(p=>p<n).length;
  const correct = outcome==='none'?CONS_L.none : outcome==='unique'?CONS_L.unique : CONS_L['inf'+(n-rkA)];
  const o = mc(r, correct, [CONS_L.none,CONS_L.unique,CONS_L.inf1,CONS_L.inf2], [CONS_L.inf3]);
  const free = range(n).filter(j=>!piv.includes(j));
  return { prompt:`<p>An augmented matrix has been reduced to the echelon form</p>${aug(A,b)}<p>(${n} unknowns x₁…x${sub(n)}). How many solutions does the system have?</p>`, kind:'mc', ...o,
    hint:'No further row reduction is needed: look for a row [0 … 0 | nonzero], then count the variable columns that have no pivot.',
    solution:`<p>Pivot positions are in columns ${piv.map(p=>p===n?'(augmented)':p+1).join(', ')}. ${outcome==='none'?'A pivot in the augmented column means a row 0 = '+fs(M[piv.length-1][n])+': inconsistent.':outcome==='unique'?'Every variable column has a pivot and the augmented column has none: exactly one solution (back-substitute).':'Consistent; free variable(s) '+free.map(f=>'x'+sub(f+1)).join(', ')+' ⇒ infinitely many solutions.'} Answer: ${correct}.</p>`, _d:{A,b} };
}),
mk('54-1-tf-wide','54-1',5,r=>{
  const m = r.int(2,3), n = m + r.int(1,2), rk = r.int(1,m); const {A} = randRank(r,m,n,rk,8);
  let b; if(rk===m || r.bool()) b = imv(A, rvec(r,n,-2,2)); else { b = rvec(r,m,-6,6); need(rank(A.map((row,i)=>row.concat([b[i]])))>rk); }
  const cons = rank(A.map((row,i)=>row.concat([b[i]])))===rk;
  const {R} = rref(A.map((row,i)=>row.concat([b[i]])));
  return { prompt:`<p>The system with augmented matrix</p>${aug(A,b)}<p>has more unknowns (${n}) than equations (${m}). True or false: it has infinitely many solutions.</p>`, kind:'tf', answer: cons,
    hint:'More unknowns than equations guarantees a free variable — but only IF the system is consistent. Check for a row [0 … 0 | nonzero].',
    solution:`<p>RREF: ${mat(R,n)} ${cons?'No inconsistent row, and at least '+(n-rk)+' free variable(s) ⇒ infinitely many solutions. TRUE.':'There is a row [0 … 0 | nonzero] ⇒ NO solution. FALSE: "more unknowns than equations" does not by itself force solutions to exist.'}</p>`, _d:{A,b} };
}),
);

G['54-2'].push(
mk('54-2-tf-abstract','54-2',4,r=>{
  const kind = r.pick(['super','sub','subind','pairwise','count','span','zero']); const n = (kind==='sub'||kind==='subind') ? r.int(3,4) : r.int(2,4);
  const vs = k => range(k).map(i=>'v'+sub(i+1)).join(', ');
  let text, truth, why, k = 3;
  if(kind==='super'){ text=`If {${vs(3)}} in ℝ${sup(n)} is linearly dependent, then {${vs(4)}} is linearly dependent.`; truth=true; why='the dependence relation for v₁, v₂, v₃ (with weight 0 on v₄) is a nontrivial relation for the larger set.'; }
  else if(kind==='sub'){ text=`If {${vs(4)}} in ℝ${sup(n)} is linearly dependent, then {${vs(3)}} is linearly dependent.`; truth=false; why='counterexample: v₁, v₂, v₃ independent and v₄ = v₁ (or v₄ = 0).'; }
  else if(kind==='subind'){ text=`If {${vs(3)}} in ℝ${sup(n)} is linearly independent, then {${vs(2)}} is linearly independent.`; truth=true; why='a relation c₁v₁ + c₂v₂ = 0 would also be a relation for the three vectors (c₃ = 0), forcing c₁ = c₂ = 0.'; k=3; }
  else if(kind==='pairwise'){ text=`If no vector in {${vs(3)}} ⊂ ℝ${sup(n)} is a multiple of another, then the set is linearly independent.`; truth=false; why='counterexample: v₁ = e₁, v₂ = e₂, v₃ = e₁ + e₂ (pairwise non-parallel but v₃ = v₁ + v₂).'; }
  else if(kind==='count'){ k = r.pick([n, n+1, n+2, n-1].filter(x=>x>=1)); text=`Every set of ${k} vector${k===1?'':'s'} in ℝ${sup(n)} is linearly dependent.`; truth = k>n; why = truth?`${k} > ${n}: more vectors than entries ⇒ a free variable in [v₁ … v${sub(k)}].`:`the first ${k} standard basis vectors are independent.`; }
  else if(kind==='span'){ k = r.pick([n-1,n,n+1].filter(x=>x>=1)); text=`Some set of ${k} vector${k>1?'s':''} spans ℝ${sup(n)}.`; truth = k>=n; why = truth?`e.g. e₁, …, e${sub(n)}${k>n?' together with any other vector':''}.`:`spanning ℝ${sup(n)} needs a pivot in each of the ${n} rows of [v₁ … v${sub(k)}], hence at least ${n} columns; ${k} &lt; ${n}.`; }
  else { k = r.int(2,4); text=`Any set of ${k} vectors in ℝ${sup(n)} that contains the zero vector is linearly dependent.`; truth=true; why='1·0 = 0 is a nontrivial dependence relation.'; }
  return { prompt:`<p>True or false: ${text}</p>`, kind:'tf', answer: truth, hint:'For a FALSE statement produce a counterexample; for a TRUE one recall the theorem (supersets of dependent sets, Theorem 8, zero vector).',
    solution:`<p>${truth?'TRUE':'FALSE'}: ${why}</p>`, _d:{kind,n,k} };
}),
);

const IMT_POOL = n => [
  ['A is row equivalent to the identity matrix', true, 'rowI'], ['the rows of A are linearly independent', true, 'rowsInd'],
  [`Ax = b has a unique solution for every b in ℝ${sup(n)}`, true, 'unique'], ['Ax = 0 has a nontrivial solution', false, 'nontriv'],
  ['Aᵀ is invertible', true, 'Atinv'], [`there is a b in ℝ${sup(n)} for which Ax = b has no solution`, false, 'nosol'],
  ['the columns of A form a linearly independent set', true, 'colsInd'], [`the columns of A form a basis of ℝ${sup(n)}`, true, 'basis'],
  ['the equation Ax = 0 has a free variable', false, 'free'], ['there is a nonzero x with Aᵀx = 0', false, 'AtNul'],
  [`x ↦ Ax maps ℝ${sup(n)} onto ℝ${sup(n)}`, true, 'onto'], ['there is a matrix D with AD = I', true, 'rightInv'] ];
G['54-3'].push(
mk('54-3-imt-concrete','54-3',4,r=>{
  const n = 3; const invt = r.bool(); let A;
  if(invt){ A = Array.from({length:3},()=>rvec(r,3,-4,4)); need(!det(A).isZero() && A.flat().filter(x=>x===0).length<=2); }
  else { A = randRank(r,3,3,2,8).A; need(A.flat().filter(x=>x===0).length<=2); }
  const chosen = r.sample(IMT_POOL(n),5); const d = det(A);
  return { prompt:`<p>Let A = ${mat(A)}. Select <b>all</b> statements that are true for this A.</p>`, kind:'multi', choices: chosen.map(p=>p[0]), answer: chosen.map((p,i)=>(p[1]===invt)?i:-1).filter(i=>i>=0),
    hint:'Decide ONE thing — is A invertible (3 pivots)? — then the IMT settles every statement at once.',
    solution:`<p>RREF(A) = ${mat(rref(A).R)}: ${invt?'3 pivots ⇒ A is invertible':'only 2 pivots ⇒ A is singular'}. Hence:</p><ul>${chosen.map(p=>'<li>'+p[0]+' — '+((p[1]===invt)?'TRUE':'FALSE')+'</li>').join('')}</ul>`, _d:{A, ids: chosen.map(p=>p[2])} };
}),
mk('54-3-tf-zeroprod','54-3',5,r=>{
  const u = rvec(r,2,-3,3), w = rvec(r,2,-3,3); need(u.some(x=>x) && w.some(x=>x));
  const A = [[u[0]*w[0],u[0]*w[1]],[u[1]*w[0],u[1]*w[1]]];
  const z = rvec(r,2,-3,3); need(z.some(x=>x)); let nv;
  if(r.bool()){ const g = gcd(w[0],w[1]); nv = [-w[1]/g, w[0]/g].map(x=>x*rnz(r,-2,2)); } else { nv = rvec(r,2,-3,3); need(nv.some(x=>x)); }
  const B = [[nv[0]*z[0],nv[0]*z[1]],[nv[1]*z[0],nv[1]*z[1]]]; need(maxAbs(A)<=9 && maxAbs(B)<=9);
  const which = r.pick(['AB','BA']); const P = which==='AB'?imul(A,B):imul(B,A); const zero = P.flat().every(x=>x===0);
  return { prompt:`<p>Let A = ${mat(A)} and B = ${mat(B)} (both nonzero). True or false: ${which==='AB'?'AB':'BA'} = 0.</p>`, kind:'tf', answer: zero,
    hint:'Just multiply. For matrices, a product can be 0 with neither factor 0 (unlike numbers), and AB = 0 does not imply BA = 0.',
    solution:`<p>${which} = ${mat(P)}. ${zero?'TRUE — a product of two NONZERO matrices can be the zero matrix (each column of the right factor solves (left factor)x = 0).':'FALSE.'}</p>`, _d:{A,B,which} };
}),
);

G['54-4'].push(
mk('54-4-props-solve','54-4',2,r=>{
  const n = r.int(2,4), a = rnz(r,-4,4), b = rnz(r,-3,3), c = r.pick([2,-1,-2,3]);
  const tp = r.pick([
    { disp:(cs)=>`det(${cs}Aᵀ B⁻¹)`, f:[{M:'A',t:1,e:1},{M:'B',t:0,e:-1}] },
    { disp:(cs)=>`det(${cs}A⁻¹ Bᵀ)`, f:[{M:'A',t:0,e:-1},{M:'B',t:1,e:1}] },
    { disp:(cs)=>`det(${cs}A³ B)`, f:[{M:'A',t:0,e:3},{M:'B',t:0,e:1}] },
  ]);
  const pw = (x,e)=>{ let y=F1; for(let t=0;t<Math.abs(e);t++) y=y.mul(x); return e<0?F1.div(y):y; };
  let v = pw(F.of(c),n); for(const f of tp.f) v = v.mul(pw(F.of(f.M==='A'?a:b), f.e));
  const cs = c===-1?'−':(c<0?'−'+(-c):String(c));
  return { prompt:`<p>A and B are ${n}×${n} matrices with det B = ${fs(b)} and ${tp.disp(cs)} = ${fs(v)}. Find det A.</p>`, kind:'num', answer: a,
    hint:`Write the given determinant in terms of det A using det(cM) = cⁿdet M (n = ${n}), det(Mᵀ) = det M, det(M⁻¹) = 1/det M; then solve.`,
    solution:`<p>${tp.disp(cs)} = (${fs(c)})${sup(n)}·${tp.f.map(f=>'(det '+f.M+')'+(f.e===1?'':sup(f.e))).join('·')} = ${fs(pw(F.of(c),n))}·${tp.f.map(f=>f.M==='A'?'(det A)'+(f.e===1?'':sup(f.e)):'('+fs(b)+')'+(f.e===1?'':sup(f.e))).join('·')}. Setting this equal to ${fs(v)} and solving: det A = ${fs(a)}.</p>`, _d:{n,b,c,f:tp.f,v:v.toNum()} };
}),
);

G['54-5'].push(
mk('54-5-nul-equations','54-5',1,r=>{
  const m = r.int(2,3), n = 5; const {A} = randRank(r,m,n,m,6); const {free, vecs, R} = nullBasis(A); const k = r.int(0,free.length-1);
  return { prompt:`<p>Let H = {x ∈ ℝ⁵ : ${A.map(row=>lin(row,xs(5))+' = 0').join(', &nbsp;')}}. H is a subspace (it is Nul A for the coefficient matrix). Find a basis of H by the free-variable method and enter the basis vector belonging to <b>x${sub(free[k]+1)}</b>.</p>`,
    kind:'list', answer: ansL(vecs[k]), hint:'Write the coefficient matrix, row reduce, solve for basic variables, and read off one vector per free variable.',
    solution:`<p>Coefficient matrix ${mat(A)} ~ ${mat(R)}. Free variables ${free.map(f=>'x'+sub(f+1)).join(', ')}; basis of H: {${vecs.map(tup).join(', ')}}, dim H = ${free.length}.</p>`, _d:{A, free, fj:free[k]} };
}),
mk('54-5-col-span-set','54-5',1,r=>{
  const rk = r.int(2,3); const {A, piv} = randRank(r,4,5,rk,9); const V = T_(A);
  return { prompt:`<p>Let v₁ = ${tup(V[0])}, v₂ = ${tup(V[1])}, v₃ = ${tup(V[2])}, v₄ = ${tup(V[3])}, v₅ = ${tup(V[4])}. Find a basis for W = Span{v₁,…,v₅} consisting of some of the vᵢ, using the pivot columns of [v₁ … v₅]. Enter the indices i of the vectors you keep.</p>`,
    kind:'list', unordered:true, answer: piv.map(p=>p+1), hint:'W = Col[v₁ … v₅]. Row reduce; the vectors in pivot positions (taken from the ORIGINAL list) form a basis.',
    solution:`<p>RREF[v₁ … v₅] = ${mat(rref(A).R)}. Pivot columns ${piv.map(p=>p+1).join(', ')} ⇒ basis {${piv.map(p=>'v'+sub(p+1)).join(', ')}}, dim W = ${rk}. The others are combinations of earlier vectors (read the weights from the RREF).</p>`, _d:{A} };
}),
mk('54-5-subspace-param','54-5',0,r=>{
  const [s,t] = r.sample([-4,-3,-2,-1,0,1,2,3,4,5],2); const a=rnz(r,-4,4), b=r.int(-4,4), c=r.int(-4,4);
  const rhs = lin([1,-(s+t),s*t],['k²','k','']);
  return { prompt:`<p>For which values of k is S = {(x, y, z) ∈ ℝ³ : ${lin([a,b,c],['x','y','z'])} = ${rhs}} a subspace of ℝ³? Enter all such k.</p>`, kind:'list', unordered:true, answer:[s,t],
    hint:'A plane ax + by + cz = d is a subspace exactly when it passes through 0, i.e. d = 0.',
    solution:`<p>S contains 0 ⇔ ${rhs} = 0 ⇔ (k ${s<0?'+ '+(-s):'− '+s})(k ${t<0?'+ '+(-t):'− '+t}) = 0 ⇔ k = ${s} or k = ${t}. For those k, S = Nul[${[a,b,c].map(fs).join(' ')}] is a subspace; otherwise 0 ∉ S.</p>`, _d:{s,t} };
}),
mk('54-5-tf-sets','54-5',4,r=>{
  const st = r.pick(['cent','amn','dot','union']); let text, truth, why; const d = {st};
  if(st==='cent'){ const M = [rvec(r,2,-3,3), rvec(r,2,-3,3)]; text=`{A ∈ M₂ₓ₂ : AM = MA}, where M = ${mat(M)}, is a subspace of M₂ₓ₂.`; truth=true; why='0 commutes with M, and if A, B commute with M so do A + B and cA. (It is the kernel of the linear map A ↦ AM − MA.)'; }
  else if(st==='amn'){ const M = [rvec(r,2,-3,3), rvec(r,2,-3,3)]; const N = [rvec(r,2,-3,3), rvec(r,2,-3,3)]; need(N.flat().some(x=>x)); d.N=N; text=`{A ∈ M₂ₓ₂ : AM = N}, where M = ${mat(M)} and N = ${mat(N)}, is a subspace of M₂ₓ₂.`; truth=false; why='the zero matrix gives 0·M = 0 ≠ N, so 0 is not in the set.'; }
  else if(st==='dot'){ const u = rvec(r,3,-3,3); need(u.some(x=>x)); const c = r.bool()?0:rnz(r,-5,5); d.c=c; text=`{x ∈ ℝ³ : x·${tup(u)} = ${fs(c)}} is a subspace of ℝ³.`; truth = c===0; why = c===0?'it is the solution set of the single homogeneous equation '+lin(u,['x₁','x₂','x₃'])+' = 0, i.e. Nul of a 1×3 matrix (a plane through 0).':'x = 0 gives 0 ≠ '+fs(c)+'.'; }
  else { const u = rvec(r,2,-3,3); need(u.some(x=>x)); const v = r.bool()? u.map(x=>x*rnz(r,-2,2)) : rvec(r,2,-3,3); need(v.some(x=>x)); d.u=u; d.v=v; truth = u[0]*v[1]-u[1]*v[0]===0;
    text=`Span{${tup(u)}} ∪ Span{${tup(v)}} is a subspace of ℝ².`; why = truth?'the two vectors are parallel, so both spans are the same line through 0.':`it is two different lines; ${tup(u)} + ${tup(v)} = ${tup([u[0]+v[0],u[1]+v[1]])} lies on neither, so it is not closed under addition.`; }
  return { prompt:`<p>True or false: ${text}</p>`, kind:'tf', answer: truth, hint:'Test 0 ∈ H first; then closure under + and scalars (unions are the usual trap: they are rarely closed under +).',
    solution:`<p>${truth?'TRUE':'FALSE'}: ${why}</p>`, _d:d };
}),
);

G['54-6'].push(
mk('54-6-rank-param','54-6',2,r=>{
  const r1 = rvec(r,4,-4,4), r2 = rvec(r,4,-4,4); need(rank([r1,r2])===2); const al = rnz(r,-2,2), be = rnz(r,-2,2); const j = r.int(0,3);
  const r3 = r1.map((x,i)=>al*x+be*r2[i]); const h0 = r3[j]; need(maxAbs([r3])<=12); need(rank([r1,r2,range(4).map(i=>i===j?1:0)])===3);
  const disp = [r1.map(fs), r2.map(fs), r3.map((x,i)=>i===j?'h':fs(x))];
  return { prompt:`<p>Let A = ${mat(disp)}. A has rank 3 except for one value of h. Find that value of h, and dim Nul A for that h. Enter: h, dim Nul A.</p>`, kind:'list', answer:[h0, 2],
    hint:'Row 3 depends on the h-entry. Eliminate rows 1–2 from row 3: rank drops to 2 exactly when row 3 becomes 0. Then use rank + dim Nul A = 4.',
    solution:`<p>R₃ − (${fs(al)})R₁ − (${fs(be)})R₂ leaves only the entry h − ${fsp(h0)} in column ${j+1}. So rank A = 2 ⇔ h = ${fs(h0)} (else 3). Then dim Nul A = 4 − 2 = 2.</p>`, _d:{r1,r2,r3,j} };
}),
mk('54-6-rank-consequence','54-6',2,r=>{
  const sc = r.pick(['allb','trivial','nulk']); let m, n, rk, text;
  if(sc==='allb'){ m = r.int(3,7); n = m + r.int(0,4); rk = m; text = `A is ${m}×${n} and Ax = b is consistent for every b in ℝ${sup(m)}.`; }
  else if(sc==='trivial'){ n = r.int(3,7); m = n + r.int(0,4); rk = n; text = `A is ${m}×${n} and Ax = 0 has only the trivial solution.`; }
  else { m = r.int(3,8); n = r.int(3,8); const k = r.int(Math.max(1,n-m), n-1); rk = n-k; text = `A is ${m}×${n} and the solution set of Ax = 0 is spanned by ${k} linearly independent vectors.`; }
  const ask = r.pick(['rank','nul','nulT','row']); const val = {rank:rk, nul:n-rk, nulT:m-rk, row:rk}[ask]; const Q = {rank:'rank A', nul:'dim Nul A', nulT:'dim Nul Aᵀ', row:'dim Row A'}[ask];
  return { prompt:`<p>${text} Find ${Q}.</p>`, kind:'num', answer: val,
    hint:'Translate the hypothesis into a rank: consistent for all b ⇔ pivot in every row (rank = m); only trivial solution ⇔ pivot in every column (rank = n); dim Nul A = n − rank.',
    solution:`<p>${sc==='allb'?'Pivot in every row ⇒ rank A = '+m:sc==='trivial'?'Pivot in every column ⇒ rank A = '+n:'dim Nul A = '+(n-rk)+' ⇒ rank A = '+n+' − '+(n-rk)+' = '+rk}. Then dim Nul A = ${n-rk}, dim Row A = ${rk}, dim Nul Aᵀ = ${m} − ${rk} = ${m-rk}. ${Q} = ${val}.</p>`, _d:{sc,m,n,rk,ask} };
}),
mk('54-6-tf-concrete','54-6',4,r=>{
  const rk = r.int(2,4); const {A} = randRank(r,4,5,rk,8); const st = r.pick(['nul','colR4','row','nulT']); const k = r.pick([rk-1,rk,rk+1,5-rk,4-rk]);
  let text, truth;
  if(st==='nul'){ text=`dim Nul A = ${k}`; truth = k===5-rk; } else if(st==='colR4'){ text='Col A = ℝ⁴'; truth = rk===4; } else if(st==='row'){ text=`dim Row A = ${k}`; truth = k===rk; } else { text=`dim Nul Aᵀ = ${k}`; truth = k===4-rk; }
  return { prompt:`<p>Let A = ${mat(A)}. True or false: ${text}.</p>`, kind:'tf', answer: truth, hint:'Row reduce to find rank A; then dim Row = dim Col = rank, dim Nul A = 5 − rank, dim Nul Aᵀ = 4 − rank.',
    solution:`<p>RREF(A) = ${mat(rref(A).R)} ⇒ rank A = ${rk}: dim Row A = ${rk}, dim Nul A = ${5-rk}, dim Nul Aᵀ = ${4-rk}, Col A ${rk===4?'=':'≠'} ℝ⁴. So "${text}" is ${truth?'TRUE':'FALSE'}.</p>`, _d:{A,st,k} };
}),
);

G['54-7'].push(
mk('54-7-power-limit','54-7',4,r=>{
  const P = randUnimod(r,2,3); const Pi = inv(P); const lam = r.pick([fr(1,2),fr(-1,2)]);
  const A = fmul(fmul(toF(P), [[F1,F0],[F0,lam]]), Pi); need(maxAbs(A)<=8);
  const Lm = fmul(fmul(toF(P), [[F1,F0],[F0,F0]]), Pi); const i = r.int(0,1), j = r.int(0,1); need(!Lm[i][j].isZero() || r.int(0,3)===0); need(!Lm[i][j].abs().eq(1) || r.int(0,1)===0);
  return { prompt:`<p>Let A = ${mat(A)}. Its eigenvalues are 1 and ${fs(lam)}. Find the (${i+1}, ${j+1}) entry of lim<sub>k→∞</sub> A<sup>k</sup>.</p>`, kind:'num', answer: ans(Lm[i][j]),
    hint:'Diagonalize A = PDP⁻¹; then Aᵏ = PDᵏP⁻¹ and Dᵏ → diag(1, 0) because |λ| < 1 for the second eigenvalue.',
    solution:`<p>Eigenvectors: for λ = 1, ${tup(P.map(x=>x[0]))}; for λ = ${fs(lam)}, ${tup(P.map(x=>x[1]))}. With P = ${mat(P)}, P⁻¹ = ${mat(Pi)}: lim Aᵏ = P·diag(1, 0)·P⁻¹ = ${mat(Lm)}. Entry (${i+1},${j+1}) = ${fs(Lm[i][j])}.</p>`, _d:{A:A.map(x=>x.map(y=>y.toNum())), i, j} };
}),
mk('54-7-similar-inv','54-7',5,r=>{
  const dg = rvec(r,3,-3,4); const B = [[dg[0], r.int(-3,3), r.int(-3,3)],[0,dg[1],r.int(-3,3)],[0,0,dg[2]]];
  const st = r.pick(['trace','det','eig','rank']); const tr = dg[0]+dg[1]+dg[2], dt = dg[0]*dg[1]*dg[2], rkB = rank(B);
  let v, text, truth;
  if(st==='trace'){ v = r.pick([tr, tr+1, tr-1, -tr]); text=`trace A = ${fs(v)}`; truth = v===tr; }
  else if(st==='det'){ v = r.pick([dt, dt+1, -dt, 2*dt]); text=`det A = ${fs(v)}`; truth = v===dt; }
  else if(st==='eig'){ v = r.pick([r.pick(dg), r.int(-3,4)]); text=`${fs(v)} is an eigenvalue of A`; truth = dg.includes(v); }
  else { v = r.pick([rkB, 3, 2]); text=`rank A = ${v}`; truth = v===rkB; }
  return { prompt:`<p>A is similar to B = ${mat(B)}. True or false: ${text}.</p>`, kind:'tf', answer: truth,
    hint:'Similar matrices share the characteristic polynomial (hence eigenvalues, trace, determinant) and the rank. B is triangular, so read its eigenvalues off the diagonal.',
    solution:`<p>B triangular ⇒ eigenvalues ${dg.map(fs).join(', ')}, trace ${tr}, det ${dt}; rank B = ${rkB}. A = PBP⁻¹ has the same invariants, so "${text}" is ${truth?'TRUE':'FALSE'}.</p>`, _d:{B,st,v} };
}),
);

G['54-8'].push(
mk('54-8-B-poly','54-8',1,r=>{
  const kind = r.pick(['pcp','shift','tap']); const a = rnz(r,-2,2), c = rnz(r,-3,3); let desc, f;
  if(kind==='pcp'){ desc=`T(p) = p′ ${c<0?'−':'+'} ${Math.abs(c)}p`; f=p=>pAdd(pDer(p), p.map(x=>x*c)); }
  else if(kind==='shift'){ desc=`T(p) = p(t ${a<0?'−':'+'} ${Math.abs(a)})`; f=p=>{ let o=[0]; let pw=[1]; for(let i=0;i<p.length;i++){ o=pAdd(o, pw.map(x=>x*p[i])); pw=pMul(pw,[a,1]); } return o; }; }
  else { desc=`T(p) = (t ${a<0?'−':'+'} ${Math.abs(a)})p′(t)`; f=p=>pMul([a,1], pDer(p)); }
  const M = T_(range(3).map(j=>pPad(f(eyeI(3)[j]),3)));
  const P = randUnimod(r,3,2); const bs = T_(P); need(bs.every(v=>v.some(x=>x)));
  const X = fmul(fmul(inv(P), M), P); need(maxAbs(X)<=20);
  return { prompt:`<p>Let T: ℙ₂ → ℙ₂, ${desc}, and B = {${bs.map(v=>poly(v)).join(', ')}}. Find the B-matrix [T]_B (row by row).</p>`, kind:'list', answer: ansL(X.flat()),
    hint:'Column j of [T]_B is [T(bⱼ)]_B. Or: [T]_B = P⁻¹MP with M the standard matrix of T and P the coordinate matrix of B.',
    solution:`<p>Standard matrix (basis 1, t, t²): M = ${mat(M)}. P = [[b₁] [b₂] [b₃]] = ${mat(P)}, P⁻¹ = ${mat(inv(P))}. [T]_B = P⁻¹MP = ${mat(X)}.</p>`, _d:{kind,a,c,P} };
}),
mk('54-8-complex-random','54-8',2,r=>{
  const A = [rvec(r,2,-5,5), rvec(r,2,-5,5)]; const tr = A[0][0]+A[1][1], dt = A[0][0]*A[1][1]-A[0][1]*A[1][0]; need(tr*tr-4*dt<0 && tr%2!==0);
  const re = fr(tr,2);
  return { prompt:`<p>A = ${mat(A)} has a pair of complex eigenvalues λ, λ̄. Find Re λ and |λ|². Enter both.</p>`, kind:'list', answer: ansL([re, F.of(dt)]),
    hint:'λ + λ̄ = 2 Re λ = trace A and λλ̄ = |λ|² = det A — no square roots needed.',
    solution:`<p>Characteristic polynomial λ² − ${fsp(tr)}λ + ${fsp(dt)}; discriminant ${tr*tr-4*dt} < 0. Re λ = trace/2 = ${fs(re)}, |λ|² = det A = ${dt}. (λ = ${fs(re)} ± (√${4*dt-tr*tr}/2)i.)</p>`, _d:{A} };
}),
mk('54-8-long-run-norm','54-8',4,r=>{
  const base = r.pick([[3,4],[4,3]]).map(x=>x*(r.bool()?1:-1)); const c = r.pick([4,6,10,5,3]);
  const A2 = [[fr(c*base[0],25), fr(-c*base[1],25)],[fr(c*base[1],25), fr(c*base[0],25)]];
  const x0 = r.pick([[3,4],[-4,3],[5,0],[0,-5],[6,8],[-8,6]]); const N = Math.hypot(x0[0],x0[1]); const k = r.int(2,5);
  let val = F.of(N); for(let t=0;t<k;t++) val = val.mul(fr(c,5));
  return { prompt:`<p>Let A = ${mat(A2)}, x₀ = ${tup(x0)} and x<sub>k+1</sub> = Ax<sub>k</sub>. Find ‖x${sub(k)}‖ (exact).</p>`, kind:'num', answer: ans(val),
    hint:'A = r·(rotation matrix) with r = √(a² + b²) = √det A. Rotations preserve length, so ‖Aᵏx₀‖ = rᵏ‖x₀‖.',
    solution:`<p>A has the form [a −b; b a] with a = ${fs(A2[0][0])}, b = ${fs(A2[1][0])}: r = √(a² + b²) = ${fs(fr(c,5))}. Each step rotates and scales by r, so ‖x${sub(k)}‖ = (${fs(fr(c,5))})${sup(k)}·${N} = ${fs(val)}. ${c<5?'(r < 1: spiral inward.)':c>5?'(r > 1: spiral outward.)':'(r = 1: stays on a circle.)'}</p>`, _d:{A:A2.map(x=>x.map(y=>y.toNum())), x0, k} };
}),
);

G['54-10'].push(
mk('54-10-gs-normalize','54-10',0,r=>{
  const M = orthonormal3(r); const a = rnz(r,-2,2), k = rnz(r,-2,2); const x1 = M[0], x2 = M[1].map((x,i)=>k*x+a*M[0][i]);
  const u2 = M[1].map(x=>fr(Math.sign(k)*x,3));
  return { prompt:`<p>Apply Gram–Schmidt to x₁ = ${tup(x1)}, x₂ = ${tup(x2)} and NORMALIZE, producing an orthonormal basis {u₁, u₂} of Span{x₁, x₂}. Enter u₂.</p>`, kind:'list', answer: ansL(u2),
    hint:'v₂ = x₂ − (x₂·x₁)/(x₁·x₁) x₁, then u₂ = v₂/‖v₂‖ (normalize at the end).',
    solution:`<p>x₂·x₁ = ${doti(x2,x1)}, x₁·x₁ = 9 ⇒ v₂ = x₂ − (${fs(fr(doti(x2,x1),9))})x₁ = ${tup(M[1].map(x=>k*x))}, ‖v₂‖ = ${3*Math.abs(k)}, u₂ = ${tup(u2)}. (u₁ = x₁/3.)</p>`, _d:{x1,x2} };
}),
mk('54-10-qr-Q','54-10',1,r=>{
  const M = orthonormal3(r); const Qi = T_(M.slice(0,2)); const Rp = [[r.int(1,3), r.int(-3,3)],[0, r.int(1,3)]]; const A = imul(Qi,Rp);
  const q2 = M[1].map(x=>fr(x,3));
  return { prompt:`<p>Find the QR factorization of A = ${mat(A)} (Q with orthonormal columns, R upper triangular with positive diagonal). Enter the <b>second column of Q</b>.</p>`, kind:'list', answer: ansL(q2),
    hint:'Q comes from Gram–Schmidt on the columns of A, normalized. R positive-diagonal fixes the signs.',
    solution:`<p>a₁ = ${tup(A.map(x=>x[0]))}, ‖a₁‖ = ${3*Rp[0][0]} ⇒ q₁ = ${tup(M[0].map(x=>fr(x,3)))}. v₂ = a₂ − (a₂·q₁)q₁ = ${tup(M[1].map(x=>x*Rp[1][1]))}, ‖v₂‖ = ${3*Rp[1][1]} ⇒ q₂ = ${tup(q2)}. (R = QᵀA = ${mat([[3*Rp[0][0],3*Rp[0][1]],[0,3*Rp[1][1]]])}.)</p>`, _d:{A} };
}),
mk('54-10-best-fit-trig','54-10',3,r=>{
  const xsv = [0,1,2,3]; const lbl = ['0','π/2','π','3π/2']; const X = [[1,1,0],[1,0,1],[1,-1,0],[1,0,-1]]; const ys = xsv.map(()=>r.int(-5,6));
  const XtX = imul(T_(X),X), Xty = imv(T_(X),ys); const beta = fmv(inv(XtX), Xty);
  return { prompt:`<p>Fit y = β₀ + β₁cos x + β₂sin x by least squares to the data (x, y): ${xsv.map((_,i)=>'('+lbl[i]+', '+fs(ys[i])+')').join(', ')}. Enter β₀, β₁, β₂.</p>`, kind:'list', answer: ansL(beta),
    hint:'Design matrix rows [1, cos xᵢ, sin xᵢ]. Here its columns are orthogonal, so XᵀX is diagonal.',
    solution:`<p>X = ${mat(X)}, y = ${tup(ys)}. XᵀX = ${mat(XtX)} (diagonal: orthogonal columns), Xᵀy = ${tup(Xty)} ⇒ β = ${tup(beta)}.</p>`, _d:{X, ys} };
}),
mk('54-10-unique-param','54-10',4,r=>{
  const c1 = rvec(r,3,-4,4); need(c1.filter(x=>x).length>=2); const k = rnz(r,-3,3); const j = r.int(0,2); need(c1[j]!==0);
  const c2 = c1.map(x=>k*x); const h0 = c2[j]; const disp = [0,1,2].map(i=>[fs(c1[i]), i===j?'h':fs(c2[i])]); const b = rvec(r,3,-5,5);
  return { prompt:`<p>Let A = ${mat(disp)}, b = ${tup(b)}. For which value of h does Ax = b fail to have a unique least-squares solution?</p>`, kind:'num', answer: h0,
    hint:'The least-squares solution is unique ⇔ the columns of A are linearly independent (⇔ AᵀA invertible).',
    solution:`<p>Column 2 matches ${fs(k)}·(column 1) in the other two entries, so the columns are dependent exactly when h = ${fs(k)}·${fsp(c1[j])} = ${fs(h0)}. Then AᵀA is singular and there are infinitely many least-squares solutions; for any other h they are unique.</p>`, _d:{c1,c2,j} };
}),
);

G['54-11'].push(
mk('54-11-sym-apply','54-11',2,r=>{
  const v1 = rvec(r,3,-2,2); need(v1.filter(x=>x).length>=2); const [l1,l2] = r.sample([-3,-2,-1,1,2,3,4],2); const x = rvec(r,3,-4,4);
  const c = fr(doti(x,v1), doti(v1,v1)); const out = x.map((xi,i)=>F.of(l2*xi).add(c.mul(v1[i]*(l1-l2))));
  return { prompt:`<p>A is a symmetric 3×3 matrix whose eigenvalues are ${fs(l1)} (with eigenvector v₁ = ${tup(v1)}) and ${fs(l2)} (with multiplicity 2). Without finding A, compute Ax for x = ${tup(x)}.</p>`, kind:'list', answer: ansL(out),
    hint:'Symmetric ⇒ the λ₂-eigenspace is exactly v₁⊥. Split x = (component along v₁) + (component ⟂ v₁) and apply A to each piece.',
    solution:`<p>Since A = Aᵀ, eigenvectors for ${fs(l2)} are orthogonal to v₁, and dimension 2 ⇒ the eigenspace is all of v₁⊥. x = c v₁ + w with c = x·v₁/v₁·v₁ = ${fs(c)}, w ⟂ v₁. Ax = ${fs(l1)}c v₁ + ${fs(l2)}w = ${fs(l2)}x + (${fs(l1)} − ${fsp(l2)})c v₁ = ${tup(out)}.</p>`, _d:{v1,l1,l2,x} };
}),
);

G['54-12'].push(
mk('54-12-find-ode-one','54-12',2,r=>{
  const R = pickRoots(r, r.pick(['rep','cx'])); const H = homInfo(R); const useSin = r.bool();
  const desc = R.kind==='rep' ? `y = t${expS(R.r)}` : `y = ${expS(R.al)}${R.al?' ':''}${trigS(R.be, useSin?'s':'c')}`;
  return { prompt:`<p>The single function ${desc} is a solution of y″ + by′ + cy = 0 (b, c real constants). Find b and c.</p>`, kind:'list', answer:[R.b, R.c],
    hint:R.kind==='rep'?'A t·e^{rt} solution only occurs when r is a DOUBLE root.':'e^{αt}cos βt or sin βt only occurs for the complex pair α ± βi (real coefficients ⇒ conjugate roots).',
    solution:`<p>${R.kind==='rep'?`t${expS(R.r)} ⇒ ${fs(R.r)} is a double root: (r − ${fsp(R.r)})²`:`⇒ roots ${fs(R.al)} ± ${R.be===1?'':R.be}i: (r − ${fsp(R.al)})² + ${R.be*R.be}`} = r² ${lin([R.b,R.c],['r',''])==='0'?'':'+ ('+lin([R.b,R.c],['r',''])+')'} ⇒ b = ${R.b}, c = ${R.c}.</p>`, _d:{fn: R.kind==='rep'?H.f[1]:H.f[useSin?1:0]} };
}),
);

G['54-14'].push(
mk('54-14-numeric-series-2','54-14',4,r=>{
  const fam = r.pick(['xcos','cubic','ppcos0','ppcosmid']); const k = r.pick([1,2,3,4,8]); let series, point, termF, exact, steps, target;
  if(fam==='xcos'){ series='the cosine series of f(x) = x on [0, π] is π/2 − (4/π) Σ<sub>n odd</sub> cos(nx)/n²'; point='x = 0'; termF=n=>k/((2*n-1)**2); target=`Σ<sub>n=1</sub><sup>∞</sup> ${k}/(2n − 1)²`; exact=k*Math.PI**2/8; steps='At x = 0 (the even extension |x| is continuous there): 0 = π/2 − (4/π)Σ1/(2n−1)² ⇒ Σ1/(2n−1)² = π²/8'; }
  else if(fam==='cubic'){ series='the sine series of f(x) = x(π − x) on [0, π] is (8/π) Σ<sub>n odd</sub> sin(nx)/n³'; point='x = π/2'; termF=n=>k*((n-1)%2?-1:1)/((2*n-1)**3); target=`Σ<sub>n=1</sub><sup>∞</sup> ${k===1?'':k}(−1)ⁿ⁺¹/(2n − 1)³`; exact=k*Math.PI**3/32; steps='At x = π/2: π²/4 = (8/π)(1 − 1/3³ + 1/5³ − …) ⇒ Σ(−1)ⁿ⁺¹/(2n−1)³ = π³/32'; }
  else if(fam==='ppcos0'){ series='the cosine series of f(x) = x(π − x) on [0, π] is π²/6 − Σ<sub>m≥1</sub> cos(2mx)/m²'; point='x = 0'; termF=n=>k/(n*n); target=`Σ<sub>m=1</sub><sup>∞</sup> ${k}/m²`; exact=k*Math.PI**2/6; steps='At x = 0: 0 = π²/6 − Σ1/m² ⇒ Σ1/m² = π²/6'; }
  else { series='the cosine series of f(x) = x(π − x) on [0, π] is π²/6 − Σ<sub>m≥1</sub> cos(2mx)/m²'; point='x = π/2'; termF=n=>k*(n%2?1:-1)/(n*n); target=`Σ<sub>m=1</sub><sup>∞</sup> ${k===1?'':k}(−1)ᵐ⁺¹/m²`; exact=k*Math.PI**2/12; steps='At x = π/2: cos(mπ) = (−1)ᵐ, so π²/4 = π²/6 − Σ(−1)ᵐ/m² ⇒ Σ(−1)ᵐ⁺¹/m² = π²/12'; }
  return { prompt:`<p>Given that ${series}, evaluate ${target} (to 3 decimal places) by evaluating the series at a suitable point.</p>`, kind:'num', answer: r6(exact),
    hint:`Try ${point}; the series converges to f there (f's extension is continuous at that point).`,
    solution:`<p>${steps}. Multiplying by ${k}: ${target} = ${dn(exact.toFixed(5))}.</p>`, _d:{termF, start:1, fam, k} };
}),
);
// ================================================================ gap fill: reduction of order, IC thresholds, concept True/False
const tPow = m => m===0 ? '1' : m===1 ? 't' : 't'+(m<0?'⁻'+sup(-m):sup(m));
const eS = r => r===0 ? '1' : `e<sup>${r===1?'':r===-1?'−':dn(String(r))}t</sup>`;
G['54-12'].push(
mk('54-12-reduction-euler','54-12',6,r=>{
  const [m1,m2] = r.sample([-3,-2,-1,1,2,3,4],2); const be = 1-m1-m2, ga = m1*m2;
  const p = 2*m1+be; // v″ + (p/t)v′ = 0
  const tm = (c,s,m)=> c===0 ? '' : ` ${c<0?'−':'+'} ${Math.abs(c)===1?'':Math.abs(c)}${s}${m===0?'':tPow(m)}`;
  return { prompt:`<p>For t > 0, y₁ = ${tPow(m1)} solves ${lin([1,be,ga],['t²y″','ty′','y'])} = 0. Use reduction of order (y₂ = v·y₁) to find a second, independent solution of the form y₂ = tᵏ. What is k?</p>`, kind:'num', answer: m2,
    hint:'Substitute y = v·y₁: the v-terms cancel (y₁ is a solution), leaving a first-order equation for w = v′.',
    solution:`<p>Put y = v·${tPow(m1)}: y′ = v′${tPow(m1)}${tm(m1,'v',m1-1)}, y″ = v″${tPow(m1)}${tm(2*m1,'v′',m1-1)}${tm(m1*(m1-1),'v',m1-2)}. Substituting, the terms in v cancel because y₁ is a solution (${dn(String(m1))}(${dn(String(m1))} − 1) + (${dn(String(be))})(${dn(String(m1))}) + (${dn(String(ga))}) = 0), leaving ${tPow(m1+1)}·[t v″ + (${dn(String(p))})v′] = 0, where ${dn(String(p))} = 2(${dn(String(m1))}) + (${dn(String(be))}). With w = v′: w′/w = −(${dn(String(p))})/t ⇒ w = ${tPow(-p)}, so v = ∫w dt ∝ ${tPow(1-p)} = ${tPow(m2-m1)} (since 1 − ${fsp(p)} = ${dn(String(m2-m1))}). Hence y₂ = v·y₁ = ${tPow(m2-m1)}·${tPow(m1)} = ${tPow(m2)}. Check: k(k−1) + (${dn(String(be))})k + (${dn(String(ga))}) = ${m2*(m2-1)+be*m2+ga} at k = ${dn(String(m2))}. So k = ${dn(String(m2))}.</p>`,
    _d:{be, ga, m1} };
}),
mk('54-12-reduction-mc','54-12',6,r=>{
  const fam = r.pick(['const','euler','lin']);
  let prompt, correct, distract, y1f, y2f, Lf, sol;
  if(fam==='const'){ const k = rnz(r,-3,3);
    prompt = `y₁ = ${eS(k)} solves ${lin([1,-2*k,k*k],['y″','y′','y'])} = 0`;
    correct = `y₂ = t${eS(k)}`; distract = [`y₂ = ${eS(-k)}`, `y₂ = t²${eS(k)}`, `y₂ = ${eS(2*k)}`, `y₂ = ${eS(k)}·ln t`];
    y1f = t=>Math.exp(k*t); y2f = t=>t*Math.exp(k*t); Lf = {P:t=>1, Q:t=>-2*k, R:t=>k*k};
    sol = `y = v${eS(k)} gives y′ = (v′ + ${dn(String(k))}v)${eS(k)}, y″ = (v″ + ${dn(String(2*k))}v′ + ${dn(String(k*k))}v)${eS(k)}. Substituting: ${eS(k)}[v″ + ${dn(String(2*k))}v′ + ${dn(String(k*k))}v − ${dn(String(2*k))}(v′ + ${dn(String(k))}v) + ${dn(String(k*k))}v] = ${eS(k)}v″ = 0 ⇒ v″ = 0 ⇒ v = c₁ + c₂t. Taking v = t: y₂ = t${eS(k)}.`; }
  else if(fam==='euler'){ const m = rnz(r,-2,3);
    prompt = `y₁ = ${tPow(m)} solves ${lin([1,1-2*m,m*m],['t²y″','ty′','y'])} = 0 for t > 0`;
    correct = `y₂ = ${tPow(m)}·ln t`; distract = [`y₂ = t·${tPow(m)}`, `y₂ = ${tPow(-m)}`, `y₂ = ${tPow(m)}·e<sup>t</sup>`, `y₂ = ${tPow(2*m)}`];
    y1f = t=>Math.pow(t,m); y2f = t=>Math.pow(t,m)*Math.log(t); Lf = {P:t=>t*t, Q:t=>(1-2*m)*t, R:t=>m*m};
    sol = `y = v${tPow(m)}: after substituting, the v-terms cancel and t${sup(m+2)}v″ + t${sup(m+1)}v′ = 0 (since 2m + (1 − 2m) = 1), i.e. t v″ + v′ = 0. With w = v′: w′/w = −1/t ⇒ w = 1/t ⇒ v = ln t. So y₂ = ${tPow(m)}·ln t (the indicial equation (k − ${fsp(m)})² = 0 has a double root).`; }
  else { const c = r.pick([-3,-2,2,3,4]); const sS = `t ${c<0?'−':'+'} ${Math.abs(c)}`, s1S = `t ${c-1<0?'−':'+'} ${Math.abs(c-1)}`;
    prompt = `y₁ = ${sS} solves (${s1S})y″ − (${sS})y′ + y = 0 (on an interval where ${s1S} ≠ 0)`;
    correct = `y₂ = e<sup>t</sup>`; distract = [`y₂ = e<sup>−t</sup>`, `y₂ = t·(${sS})`, `y₂ = (${sS})·ln t`, `y₂ = t²`];
    y1f = t=>t+c; y2f = t=>Math.exp(t); Lf = {P:t=>t+c-1, Q:t=>-(t+c), R:t=>1};
    sol = `Write s = ${sS} (so s − 1 = ${s1S}). y = v·s: y′ = v′s + v, y″ = v″s + 2v′. Substituting, the v-terms cancel (y₁ is a solution) and (s − 1)s v″ + [2(s − 1) − s²]v′ = 0. With w = v′: w′/w = (s² − 2s + 2)/(s(s − 1)) = 1 − 2/s + 1/(s − 1) (partial fractions). Integrating: ln w = t − 2 ln s + ln(s − 1), so w = e<sup>t</sup>(s − 1)/s², and v = e<sup>t</sup>/s (check: (e<sup>t</sup>/s)′ = e<sup>t</sup>(s − 1)/s²). So y₂ = v·y₁ = e<sup>t</sup>.`; }
  const o = mc(r, correct, distract);
  return { prompt:`<p>Given that ${prompt}, use reduction of order to find a second solution independent of y₁.</p>`, kind:'mc', ...o,
    hint:'Set y₂ = v·y₁, substitute, and solve the first-order equation for w = v′ (the terms with v alone cancel).',
    solution:`<p>${sol} Check: y₂ satisfies the equation and y₂/y₁ is not constant, so {y₁, y₂} is a fundamental set.</p>`, _d:{y1f, y2f, Lf, fam, label:correct} };
}, {classes:['const','const','euler','euler','lin'], of:q=>q._d.fam}),
mk('54-12-ic-threshold','54-12',1,r=>{
  const kind = r.pick(['real','rep']); const y0 = rnz(r,-3,3); let L, thr, desc, sol;
  if(kind==='real'){ const r1 = r.int(1,3), r2 = r.pick([-3,-2,-1]); L = {a:1,b:-(r1+r2),c:r1*r2}; thr = r2*y0;
    desc = 'y(t) → 0 as t → ∞';
    sol = `Roots r = ${r1}, ${r2}: y = c₁e<sup>${r1===1?'':r1}t</sup> + c₂e<sup>${dn(String(r2))}t</sup>. From y(0) = ${fs(y0)}, y′(0) = α: c₁ + c₂ = ${fs(y0)}, ${r1}c₁ ${r2<0?'−':'+'} ${Math.abs(r2)}c₂ = α ⇒ c₁ = (α − (${dn(String(r2))})(${fs(y0)}))/${r1-r2} = (α ${-r2*y0<0?'−':'+'} ${Math.abs(r2*y0)})/${r1-r2}. The growing term e<sup>${r1===1?'':r1}t</sup> disappears iff c₁ = 0 ⇔ α = ${fs(thr)}; then y = ${fs(y0)}e<sup>${dn(String(r2))}t</sup> → 0. (α > ${fs(thr)}: y → +∞; α &lt; ${fs(thr)}: y → −∞.)`; }
  else { const k = r.int(1,3); L = {a:1,b:-2*k,c:k*k}; thr = k*y0;
    desc = `the long-run sign of y changes (y → +∞ for α above it, y → −∞ below it); this is the threshold value`;
    sol = `Double root r = ${k}: y = (c₁ + c₂t)e<sup>${k===1?'':k}t</sup>. y(0) = c₁ = ${fs(y0)}; y′(0) = ${k}c₁ + c₂ = α ⇒ c₂ = α − ${fsp(k*y0)}. For large t the term c₂t dominates, so y → +∞ if α > ${fs(thr)} and y → −∞ if α &lt; ${fs(thr)}. At α = ${fs(thr)}, y = ${fs(y0)}e<sup>${k===1?'':k}t</sup> → ${y0>0?'+':'−'}∞.`; }
  return { prompt:`<p>Consider ${odeS(L)} = 0, y(0) = ${fs(y0)}, y′(0) = α. Find the value of α at which ${desc}.</p>`, kind:'num', answer: ans(thr),
    hint:'Solve with general α, then look at the coefficient of the dominant (fastest-growing) term as t → ∞.',
    solution:`<p>${sol} Threshold: α = ${fs(thr)}.</p>`, _d:{L, y0, kind, thr} };
}),
mk('54-12-tf-concept','54-12',5,r=>{
  const idea = r.pick(['comb','comb','uc']); let st, truth, why, d;
  if(idea==='comb'){ const r1 = rnz(r,-2,2), c = rnz(r,-4,4); const L = {a:1,b:-r1,c:0}; // y″ − r1 y′ = c ⇒ y_p = −(c/r1)t
    const a = r.int(-2,3), b = r.int(-2,3); need(a!==0||b!==0);
    const q0 = fr(-c,r1); const yp = q0.d===1 ? `${q0.n===1?'':q0.n===-1?'−':fs(q0)}t` : `${q0.n<0?'−':''}(${fs(q0.n<0?q0.neg():q0)})t`;
    st = `y₁ = ${yp} + 1 and y₂ = ${yp} + ${eS(r1)} both solve ${odeS(L)} = ${fs(c)}. Then ${lin([a,b],['y₁','y₂'])} is also a solution.`;
    truth = a+b===1; why = `L[${lin([a,b],['y₁','y₂'])}] = ${dn(String(a))}L[y₁] ${b<0?'−':'+'} ${Math.abs(b)}L[y₂] = (${dn(String(a))} ${b<0?'−':'+'} ${Math.abs(b)})·${fsp(c)} = ${fs(c*(a+b))}, which equals ${fs(c)} only if the weights add to 1 (here ${dn(String(a+b))}). Solutions of a NONhomogeneous equation are not a subspace.`;
    d = {idea, L, c, a, b, r1}; }
  else { const w = r.int(1,3), k = rnz(r,-3,3); const g = r.pick(['sin2','cos2','tan','inv']);
    const kS = k===1?'':k===-1?'−':fs(k)+' '; const gS = {sin2:`${kS}sin²(${w===1?'':w}t)`, cos2:`${kS}cos²(${w===1?'':w}t)`, tan:`${kS}tan(${w===1?'':w}t)`, inv:`${fs(k)}/t`}[g];
    st = `Undetermined coefficients can produce a particular solution of y″ + 4y′ + 5y = ${gS}.`;
    truth = g==='sin2'||g==='cos2';
    why = truth ? `${g==='sin2'?'sin²':'cos²'}(${w===1?'':w}t) = (1 ${g==='sin2'?'−':'+'} cos(${2*w}t))/2 is a sum of a constant and a cosine, both in the undetermined-coefficients family: try A + B cos(${2*w}t) + C sin(${2*w}t).` : `${g==='tan'?'tan':'1/t'} is not a combination of polynomials, exponentials, sines and cosines (its derivatives never close up); use variation of parameters instead.`;
    d = {idea, g}; }
  return { prompt:`<p>True or false: ${st}</p>`, kind:'tf', answer: truth, hint: idea==='comb' ? 'L is linear: L[ay₁ + by₂] = aL[y₁] + bL[y₂].' : 'Undetermined coefficients works only for forcing built from polynomials, eᵏᵗ, cos ωt, sin ωt (rewrite powers of sin/cos with double-angle formulas).',
    solution:`<p>${truth?'TRUE':'FALSE'}. ${why}</p>`, _d:d };
}),
);
G['54-13'].push(
mk('54-13-tf-concept','54-13',5,r=>{
  const idea = r.pick(['nondiag','wronsk','real3']); let st, truth, why, d;
  if(idea==='nondiag'){ const l = rnz(r,-3,3); const jordan = r.bool(); const {A} = diagMat(r,2,{D:[l,l],jordan,amax:10}); const claim = r.bool();
    st = claim ? `x′ = ${mat(A)}x has two linearly independent solutions on ℝ.` : `every solution of x′ = ${mat(A)}x has the form e<sup>${dn(String(l))}t</sup>(c₁v₁ + c₂v₂) with v₁, v₂ eigenvectors of A.`;
    truth = claim ? true : !jordan;
    why = claim ? `Existence–uniqueness gives a 2-dimensional solution space for ANY constant A (diagonalizable or not)${jordan?'; here A is defective, so the second solution is e^{λt}(tv + u)':''}.` : (jordan ? `A − ${fsp(l)}I has rank 1: only one independent eigenvector, so a solution e^{λt}(tv + u) with a t term is needed.` : `A = ${fs(l)}I: every vector is an eigenvector, so x = e^{λt}x(0) always has that form.`);
    d = {idea, A, l, claim, jordan}; }
  else if(idea==='wronsk'){ const a = rnz(r,-2,2); const same = r.bool(); const b = same ? a : a + rnz(r,-2,2); const c = rnz(r,-3,3);
    st = `x₁(t) = (e<sup>${dn(String(a))}t</sup>, 0) and x₂(t) = (${fs(c)}e<sup>${dn(String(b))}t</sup>, 0) have Wronskian det[x₁ x₂] = 0 for all t, so they are linearly dependent on ℝ.`;
    truth = same; why = same ? `x₂ = ${fs(c)}x₁ for all t: dependent.` : `x₂/x₁ = ${fs(c)}e<sup>${dn(String(b-a))}t</sup> is not constant, so no fixed c gives x₂ = c·x₁: independent although W ≡ 0. (The zero-Wronskian test only applies to solutions of one system x′ = A(t)x.)`;
    d = {idea, a, b, c}; }
  else { const n = r.pick([2,3,3]); let A; if(n===3){ A = Array.from({length:3},()=>rvec(r,3,-3,3)); } else { const al = r.int(-2,2), be = r.int(0,2); const P2 = randUnimod(r,2,2); A = imul(imul(P2,[[al,-be],[be,al]]), inv(P2).map(x=>x.map(y=>y.n))); need(maxAbs(A)<=12); }
    const tr = n===2 ? A[0][0]+A[1][1] : 0, dt = n===2 ? A[0][0]*A[1][1]-A[0][1]*A[1][0] : 0;
    truth = n===3 ? true : tr*tr-4*dt >= 0;
    st = `x′ = ${mat(A)}x has a nonzero solution of the form e<sup>λt</sup>v with λ real and v a real vector.`;
    why = n===3 ? `The characteristic polynomial is a real cubic, so it has a real root λ; a real eigenvector v for it gives the real solution e<sup>λt</sup>v.` : `trace = ${tr}, det = ${dt}, discriminant ${tr*tr-4*dt} ${tr*tr-4*dt>=0?'≥ 0: a real eigenvalue with a real eigenvector exists':'&lt; 0: both eigenvalues are non-real, so no real eigenvector exists'}.`;
    d = {idea, A}; }
  return { prompt:`<p>True or false: ${st}</p>`, kind:'tf', answer: truth, hint:'Solution spaces of x′ = Ax always have dimension n; eigen-solutions need real eigenvalues; W ≡ 0 implies dependence only for solutions of one system.',
    solution:`<p>${truth?'TRUE':'FALSE'}. ${why}</p>`, _d:d };
}),
);
G['54-11'].push(
mk('54-11-tf-concept','54-11',4,r=>{
  const idea = r.pick(['sv','sigma','unique','orth','psd','inv']); let st, truth, why, d;
  if(idea==='sv'){ const symm = r.bool(); let A;
    if(symm){ const a = r.int(1,4), b = r.int(-2,2); A = [[a+2, b],[b, a]]; need(A[0][0]*A[1][1]-b*b>=0); }
    else { A = [[r.int(1,4), rnz(r,-3,3)],[0, r.int(1,4)]]; }
    st = `the singular values of A = ${mat(A)} are exactly its eigenvalues.`;
    const sv = (()=>{ const M = imul(T_(A),A); const t = M[0][0]+M[1][1], dd = M[0][0]*M[1][1]-M[0][1]*M[1][0]; const s = Math.sqrt(t*t-4*dd); return [Math.sqrt((t+s)/2), Math.sqrt(Math.max(0,(t-s)/2))]; })();
    const t2 = A[0][0]+A[1][1], d2 = A[0][0]*A[1][1]-A[0][1]*A[1][0]; const s2 = Math.sqrt(t2*t2-4*d2); const ev = [(t2+s2)/2,(t2-s2)/2];
    truth = Math.abs(sv[0]-ev[0])<1e-9 && Math.abs(sv[1]-ev[1])<1e-9;
    why = `Singular values are √(eigenvalues of AᵀA) ≈ ${sv.map(x=>x.toFixed(4)).join(', ')}; eigenvalues of A are ${ev.map(x=>dn(x.toFixed(4))).join(', ')}. They agree only for symmetric A with nonnegative eigenvalues${symm?' (as here)':''}.`;
    d = {idea, A}; }
  else if(idea==='sigma'){ const m = r.int(2,5), n = r.int(2,5); need(m!==n);
    st = `for every ${m}×${n} matrix A with SVD A = UΣVᵀ, the matrix Σ has at least one row of zeros.`;
    truth = m>n; why = `Σ is ${m}×${n} with at most min(${m}, ${n}) = ${Math.min(m,n)} nonzero diagonal entries; ${m>n?'the last '+(m-n)+' row(s) are zero':'every row has a diagonal position, and for full rank no row is zero (only extra columns are zero)'}.`;
    d = {idea, m, n}; }
  else if(idea==='unique'){ const A = [rvec(r,2,-3,3), rvec(r,2,-3,3)]; need(Math.abs(A[0][0]*A[1][1]-A[0][1]*A[1][0])>0);
    st = `the matrices U and V in an SVD A = UΣVᵀ of A = ${mat(A)} are uniquely determined by A.`;
    truth = false; why = `If A = UΣVᵀ then also A = (−U)Σ(−V)ᵀ, so U and V are never unique (Σ is unique).`; d = {idea}; }
  else if(idea==='orth'){ const kind = r.pick(['rot','rot','refl']); let U, txt;
    if(kind==='rot'){ const ang = r.pick([90,180,270]); const c = Math.round(Math.cos(ang*Math.PI/180)), s = Math.round(Math.sin(ang*Math.PI/180)); U = [[c,-s],[s,c]]; txt = `the rotation by ${ang}°`; }
    else { U = [[0,1],[1,0]]; txt = 'the reflection across y = x'; }
    st = `every eigenvalue of the orthogonal matrix of ${txt} is real (and equal to 1 or −1).`;
    const tr = U[0][0]+U[1][1], dd = U[0][0]*U[1][1]-U[0][1]*U[1][0]; truth = tr*tr-4*dd >= -1e-12;
    why = `trace = ${dn(String(tr))}, det = ${dn(String(dd))}: discriminant ${dn(String(tr*tr-4*dd))} ${truth?'≥ 0, eigenvalues real (±1)':'< 0, so the eigenvalues are non-real e^{±iθ} with |λ| = 1'}. Orthogonal matrices have |λ| = 1 but need not have real eigenvalues.`;
    d = {idea, U}; }
  else if(idea==='psd'){ const B = [rvec(r,2,-3,3), rvec(r,2,-3,3)]; const gram = r.bool(); let A;
    if(gram) A = imul(T_(B),B); else { const a = r.int(1,4); A = [[a, a+r.int(1,3)],[a+r.int(1,3), a]]; A[1][0] = A[0][1]; }
    const t = A[0][0]+A[1][1], dd = A[0][0]*A[1][1]-A[0][1]*A[1][0];
    st = `the symmetric matrix A = ${mat(A)} satisfies xᵀAx ≥ 0 for every x in ℝ².`;
    truth = t>=0 && dd>=0; why = `xᵀAx ≥ 0 for all x ⇔ every eigenvalue ≥ 0 (expand x in an orthonormal eigenbasis: xᵀAx = Σλᵢcᵢ²). Here trace = ${t}, det = ${dd}: ${truth?'both ≥ 0, so both eigenvalues are ≥ 0':'det < 0 (or trace < 0), so some eigenvalue is negative'}.${gram?' (A = BᵀB, so xᵀAx = ‖Bx‖² ≥ 0.)':''}`;
    d = {idea, A}; }
  else { const symm = r.bool(); let A; if(symm){ A = symMat(r,false).A; } else { A = [[r.int(1,3), rnz(r,-2,2), r.int(-2,2)],[0, r.int(1,3), r.int(-2,2)],[0, r.int(-2,2), r.int(1,3)]]; }
    // W = span of an eigenvector v; test whether W⊥ is invariant
    const ev = symm ? null : [1,0,0];
    st = symm ? `A = ${mat(A)} and W is spanned by an eigenvector of A. Then A maps W⊥ into W⊥.` : `A = ${mat(A)}, W = Span{e₁} (note Ae₁ ∈ W). Then A maps W⊥ = Span{e₂, e₃} into W⊥.`;
    truth = symm ? true : (A[0][1]===0 && A[0][2]===0);
    why = symm ? `A is symmetric: if Av = λv and w ⟂ v then (Aw)·v = w·(Av) = λ(w·v) = 0, so Aw ∈ W⊥.` : `Ae₂ = ${tup(A.map(x=>x[1]))} and Ae₃ = ${tup(A.map(x=>x[2]))}; their first entries are ${A[0][1]}, ${A[0][2]}. ${truth?'Both 0, so W⊥ is invariant.':'A nonzero first entry means A moves W⊥ out of itself: the statement needs A symmetric.'}`;
    d = {idea, A, symm}; }
  return { prompt:`<p>True or false: ${st}</p>`, kind:'tf', answer: truth, hint:'σᵢ = √(eigenvalues of AᵀA); Σ has the shape of A; (−U)Σ(−V)ᵀ = UΣVᵀ; orthogonal ⇒ |λ| = 1; xᵀAx = Σλᵢcᵢ²; symmetric A preserves orthogonal complements of eigenspaces.',
    solution:`<p>${truth?'TRUE':'FALSE'}. ${why}</p>`, _d:d };
}),
);
G['54-9'].push(
mk('54-9-tf-concept','54-9',5,r=>{
  const u = rvec(r,3,-3,3), v = rvec(r,3,-4,4); need(u.some(x=>x)); const c = r.pick([2,3,-2,-1]); const claimK = r.pick([c, c, c*c, 1]);
  const uu = u.reduce((s,x)=>s+x*x,0), vu = u.reduce((s,x,i)=>s+x*v[i],0); need(vu!==0);
  const w = u.map(x=>fr(vu*x,uu));
  const truth = claimK===c;
  return { prompt:`<p>Let W = Span{${tup(u)}} and v = ${tup(v)}. The point of W closest to v is w = ${tup(w)}. True or false: the point of W closest to ${fs(c)}v is ${claimK===1?'':fs(claimK)}w.</p>`, kind:'tf', answer: truth,
    hint:'Projection is linear: proj_W(cv) = c·proj_W(v).',
    solution:`<p>${truth?'TRUE':'FALSE'}. The closest point is the orthogonal projection, and proj_W(${fs(c)}v) = ((${fs(c)}v)·u/u·u)u = ${fs(c)}·proj_W(v) = ${fs(c)}w = ${tup(w.map(x=>x.mul(c)))}${truth?'':', not '+tup(w.map(x=>x.mul(claimK)))}.</p>`, _d:{u, v, c, claimK} };
}),
);
G['54-7'].push(
mk('54-7-tf-concept','54-7',5,r=>{
  const A = [[r.int(-2,3), rnz(r,-3,3), r.int(-2,2)],[0, r.int(-2,3), r.int(-2,2)],[0, 0, r.int(-2,3)]];
  const idea = r.pick(['eig','vec']); let st, truth, why;
  if(idea==='eig'){ st = `A = ${mat(A)} and Aᵀ have the same eigenvalues.`; truth = true; why = `det(Aᵀ − λI) = det((A − λI)ᵀ) = det(A − λI): same characteristic polynomial. (Here both have ${A[0][0]}, ${A[1][1]}, ${A[2][2]}.)`; }
  else { st = `e₁ is an eigenvector of A = ${mat(A)}, so e₁ is also an eigenvector of Aᵀ.`; truth = A[0][1]===0 && A[0][2]===0; why = `Aᵀe₁ = first row of A = ${tup(A[0])}, ${truth?'a multiple of e₁':'not a multiple of e₁'}. A and Aᵀ share eigenvalues, not eigenvectors.`; }
  return { prompt:`<p>True or false: ${st}</p>`, kind:'tf', answer: truth, hint:'det Aᵀ = det A gives the same characteristic polynomial; eigenvectors can differ.', solution:`<p>${truth?'TRUE':'FALSE'}. ${why}</p>`, _d:{A, idea} };
}),
);
G['54-1'].push(
mk('54-1-tf-concept','54-1',5,r=>{
  const n = r.pick([2,3]); const A = Array.from({length:n},()=>rvec(r,n,-3,3)); const i = r.int(0,n-1), j = r.int(0,n-1);
  const B = A.map(x=>x.slice()); B[i][j] += rnz(r,-3,3);
  const ra = rank(A), rb = rank(B); const same = JSON.stringify(rref(A).R.map(x=>x.map(String))) === JSON.stringify(rref(B).R.map(x=>x.map(String)));
  return { prompt:`<p>A = ${mat(A)} and B = ${mat(B)} differ only in entry (${i+1}, ${j+1}). True or false: A and B are row equivalent.</p>`, kind:'tf', answer: same,
    hint:'Row equivalent ⇔ same reduced echelon form. Changing one entry can keep it (e.g. both invertible: both reduce to I) or change it.',
    solution:`<p>${same?'TRUE':'FALSE'}. RREF(A) = ${mat(rref(A).R)} (${ra} pivots), RREF(B) = ${mat(rref(B).R)} (${rb} pivots). Row equivalent ⇔ the reduced echelon forms agree${same?'':'; they do not'}.</p>`, _d:{A, B} };
}),
);


// ================================================================ HARD TIER (level:'hard')
// Final-exam-hard, multi-step generators (2–4 chained steps, parameters, edge cases, concept combinations).
// Independent checks: verify/test_gen54_hard.js.
const mkH = (id, unit, ti, f, bal) => Object.assign(mk(id, unit, ti, f, bal), { level:'hard' });
// --- polynomials in one variable (coefficient arrays, low → high, entries F)
const pnorm = p => { p = p.map(x=>F.of(x)); while(p.length>1 && p[p.length-1].isZero()) p.pop(); return p; };
const padd = (p,q) => pnorm(Array.from({length:Math.max(p.length,q.length)},(_,i)=>F.of(p[i]||0).add(F.of(q[i]||0))));
const pmul = (p,q) => { const o = Array(p.length+q.length-1).fill(F0); p.forEach((a,i)=>q.forEach((b,j)=>{ o[i+j]=o[i+j].add(F.of(a).mul(F.of(b))); })); return pnorm(o); };
const pscale = (p,c) => pnorm(p.map(a=>F.of(a).mul(F.of(c))));
function pdet(M){ const n=M.length; if(n===1) return pnorm(M[0][0]); let s=[F0];
  for(let j=0;j<n;j++){ const minor = M.slice(1).map(r=>r.filter((_,k)=>k!==j)); s = padd(s, pscale(pmul(pnorm(M[0][j]), pdet(minor)), j%2?-1:1)); } return s; }
const pS = (p,v) => { v=v||'h'; p=pnorm(p); const names = p.map((_,i)=>i===0?'':i===1?v:v+sup(i)); return lin(p.slice().reverse(), names.slice().reverse()); };
function expandH(M, row, v){ // cofactor expansion of a matrix with polynomial entries along `row`
  const n=M.length; const terms=[]; let s=[F0];
  for(let j=0;j<n;j++){ const e = pnorm(M[row][j]); if(e.length===1 && e[0].isZero()) continue;
    const minor = M.filter((_,i)=>i!==row).map(r=>r.filter((_,k)=>k!==j)); const md = pdet(minor); const sg = (row+j)%2?-1:1;
    terms.push(`${sg<0?'− ':'+ '}(${pS(e,v)})·(${pS(md,v)})`); s = padd(s, pscale(pmul(e,md),sg)); }
  return { html:`expanding along row ${row+1} (minors already evaluated): det = ${terms.join(' ').replace(/^\+ /,'')} = ${pS(s,v)}`, p:s };
}
function intRoots(al,be,ga){ al=F.of(al); be=F.of(be); ga=F.of(ga); if(al.isZero()) return null; const D = be.mul(be).sub(al.mul(ga).mul(4)); if(D.d!==1||D.n<=0) return null;
  const s=Math.round(Math.sqrt(D.n)); if(s*s!==D.n) return null; const h1=be.neg().add(s).div(al.mul(2)), h2=be.neg().sub(s).div(al.mul(2));
  if(!h1.isInt()||!h2.isInt()) return null; return [h1.n,h2.n]; }
function lcmI(a,b){ return a/gcd(a,b)*b; }
function intScale(v){ const L = v.reduce((l,x)=>lcmI(l,F.of(x).d),1); const w = v.map(x=>F.of(x).mul(L).n); const g = w.reduce((g,x)=>gcd(g,x),0)||1; return w.map(x=>x/g); }
const fpow = (x,e) => { x=F.of(x); let o=F1; for(let i=0;i<Math.abs(e);i++) o=o.mul(x); return e<0? F1.div(o) : o; };
const hExp = e => ({1:'',[-1]:'⁻¹',2:'²',[-2]:'⁻²',3:'³'})[e];
const Rn = i => 'R'+sub(i+1);
function opS(o){ if(o.t==='swap') return `${Rn(o.i)} ↔ ${Rn(o.j)}`; if(o.t==='add'){ const k=F.of(o.k); return `${Rn(o.i)} ← ${Rn(o.i)} ${k.sign()<0?'−':'+'} ${k.abs().eq(1)?'':fs(k.abs())}${Rn(o.j)}`; } return `${Rn(o.i)} ← ${fsp(o.k)}·${Rn(o.i)}`; }
function applyOp(M,o){ const X = M.map(r=>r.map(x=>F.of(x))); if(o.t==='swap'){ const t=X[o.i]; X[o.i]=X[o.j]; X[o.j]=t; } else if(o.t==='add') X[o.i] = X[o.i].map((x,c)=>x.add(X[o.j][c].mul(F.of(o.k)))); else X[o.i] = X[o.i].map(x=>x.mul(F.of(o.k))); return X; }
function randOp(r,n){ const t = r.pick(['add','add','swap','scale']); const i = r.int(0,n-1); let j = r.int(0,n-2); if(j>=i) j++;
  if(t==='add') return {t,i,j,k:rnz(r,-3,3)}; if(t==='swap') return {t,i,j}; return {t,i,k:r.pick([2,-1,3,-2])}; }
const opNum = o => Object.assign({}, o, o.k!==undefined ? {k:F.of(o.k).toNum()} : {});
const colOf = (M,j) => M.map(row=>row[j]);
const matS = M => mat(M.map(r=>r.map(x=>typeof x==='string'?x:fs(x))));
const e3 = x => f3(x);
const eT = r => r===0 ? '' : `e<sup>${r===1?'':r===-1?'−':dn(String(r))}t</sup>`;
function eigSym2(g11,g12,g22){ const tr=g11+g22, dt=g11*g22-g12*g12, s=Math.sqrt(Math.max(0,tr*tr/4-dt)); const l1=tr/2+s, l2=tr/2-s;
  const vec=l=>{ let v = Math.abs(g12)>1e-12 ? [g12, l-g11] : (Math.abs(l-g11)<1e-12?[1,0]:[0,1]); const nr=Math.hypot(v[0],v[1]); return v.map(x=>x/nr); };
  return {l1,l2,v1:vec(l1),v2:vec(l2)}; }
const Q3 = [[1,2,2],[2,1,-2],[2,-2,1]];
function signedPerm(r, M){ const rp=r.shuffle(M.map((_,i)=>i)), cp=r.shuffle(M[0].map((_,j)=>j)); const sg=M[0].map(()=>r.pick([1,-1])); return rp.map(i=>cp.map((j,k)=>M[i][j]*sg[k])); }

// ---------------- 54-1
G['54-1'].push(
mkH('54-1-hard-two-h','54-1',2,r=>{
  const M = Array.from({length:3},()=>rvec(r,3,-3,3));
  const i1=r.int(0,2), i2=(i1+r.int(1,2))%3, j1=r.int(0,2), j2=(j1+r.int(1,2))%3;
  const isH=(a,b)=>(a===i1&&b===j1)||(a===i2&&b===j2);
  const At = h => M.map((row,a)=>row.map((x,b)=>isH(a,b)?h:x));
  const MP = M.map((row,a)=>row.map((x,b)=>isH(a,b)?[0,1]:[x]));
  const E = expandH(MP,i1); need(E.p.length===3);
  const rt = intRoots(E.p[2],E.p[1],E.p[0]); need(rt && rt.every(x=>Math.abs(x)<=6));
  const b = rvec(r,3,-4,4); need(b.some(x=>x));
  const cons = h => rank(At(h).map((row,i)=>row.concat([b[i]]))) === rank(At(h));
  const c = rt.map(cons); need(c[0]!==c[1]);
  const hInf = c[0]?rt[0]:rt[1], hNo = c[0]?rt[1]:rt[0];
  const S = M.map((row,a)=>row.map((x,bb)=>isH(a,bb)?'h':fs(x)).concat([fs(b[a])]));
  const show = h => { const R = rref(At(h).map((row,i)=>row.concat([b[i]]))); return `h = ${fs(h)}: [A | b] ~ ${mat(R.R,3)} ${R.piv.includes(3)?'has a pivot in the augmented column ⇒ inconsistent (no solution)':'has no pivot in the augmented column and a free variable ⇒ infinitely many solutions'}.`; };
  return { prompt:`<p>Consider the linear system with augmented matrix</p>${mat(S,3)}<p>Exactly two values of h make the coefficient matrix singular; for one of them the system has infinitely many solutions and for the other it has none. Enter the value of h giving infinitely many solutions, then the value giving no solution.</p>`,
    kind:'list', answer:[hInf,hNo], hint:'Row reduce A(h) keeping h: losing the third pivot gives a quadratic equation in h. At each root row reduce [A | b] and look for a pivot in the last column.',
    solution:`<p>Step 1. Row reduce the coefficient matrix A(h) carrying h along and clearing denominators: it loses its third pivot exactly when ${pS(E.p,'h')} = 0, with roots h = ${fs(rt[0])} and h = ${fs(rt[1])}. For any other h, A has 3 pivots ⇒ exactly one solution.</p><p>Step 2. ${show(rt[0])}</p><p>Step 3. ${show(rt[1])}</p><p>Answer: infinitely many solutions at h = ${fs(hInf)}, none at h = ${fs(hNo)}.</p>`,
    _d:{M, pos:[[i1,j1],[i2,j2]], b} };
}),
mkH('54-1-hard-pvf-constraint','54-1',3,r=>{
  const {A} = randRank(r,3,4,3,6);
  const x0 = rvec(r,4,-3,3); const b = imv(A,x0);
  const NB = nullBasis(A); const u = NB.vecs[0], f = NB.free[0];
  const c = rvec(r,4,-2,2); const cu = dotF(c,u); need(!cu.isZero() && c.filter(x=>x).length>=2);
  const g = doti(c,x0);
  const R = rref(A.map((row,i)=>row.concat([b[i]]))).R;
  const p = Array(4).fill(F0); NB.piv.forEach((pc,i)=>{ p[pc]=R[i][4]; });
  const cp = dotF(c,p); const t = F.of(g).sub(cp).div(cu);
  const x = p.map((pi,i)=>pi.add(t.mul(u[i]))); need(x.every((xi,i)=>xi.eq(x0[i])));
  const X = xs(4);
  return { prompt:`<p>Let A = ${mat(A)} and b = ${col(b)}.</p><p>(1) Write the solution set of Ax = b in parametric vector form x = p + t·u (free variable ${X[f]} = t, so p has ${X[f]} = 0). (2) Among these solutions find the unique one that also satisfies ${lin(c,X)} = ${fs(g)}. Enter that solution x.</p>`,
    kind:'list', answer: ansL(x), hint:'RREF of [A | b] gives x = p + t·u; substitute into the extra equation to get t.',
    solution:`<p>Step 1. [A | b] ~ ${mat(R,4)}; pivot columns ${NB.piv.map(j=>j+1).join(', ')}, so ${X[f]} is free.</p><p>Step 2. x = p + t·u with p = ${tup(p)} and u = ${tup(u)} (Au = 0).</p><p>Step 3. The extra equation: c·x = c·p + t(c·u) = ${fs(cp)} + t·${fsp(cu)} = ${fs(g)} ⇒ t = ${fs(t)}.</p><p>Step 4. x = p + (${fs(t)})u = ${tup(x)}.</p>`, _d:{A, b, c, g} };
}),
mkH('54-1-hard-span-hk','54-1',4,r=>{
  const v1=rvec(r,3,-4,4), v2=rvec(r,3,-4,4); const m = v1[0]*v2[1]-v1[1]*v2[0]; need(m!==0);
  const al=rnz(r,-2,2), be=rnz(r,-2,2); const w=v1.map((x,i)=>al*x+be*v2[i]); const h0=w[2]; need(Math.abs(h0)<=12 && Math.abs(w[0])<=9 && Math.abs(w[1])<=9);
  const b1=r.int(-6,6), b2=r.int(-6,6); need(b1||b2);
  const c1=fr(b1*v2[1]-v2[0]*b2,m), c2=fr(v1[0]*b2-b1*v1[1],m); const k0=c1.mul(v1[2]).add(c2.mul(v2[2]));
  const VP = [[[v1[0]],[v2[0]],[w[0]]],[[v1[1]],[v2[1]],[w[1]]],[[v1[2]],[v2[2]],[0,1]]];
  const E = expandH(VP,2);
  return { prompt:`<p>Let v₁ = ${col(v1)}, v₂ = ${col(v2)}, v₃ = ${matS([[w[0]],[w[1]],['h']])} and b = ${matS([[b1],[b2],['k']])}.</p><p>(1) Find the value of h for which {v₁, v₂, v₃} does NOT span ℝ³. (2) For that h, find the value of k for which b ∈ Span{v₁, v₂, v₃}. Enter h, then k.</p>`,
    kind:'list', answer:[h0, ans(k0)], hint:'Columns span ℝ³ ⇔ a pivot in every row. Compare v₃ with a combination of v₁, v₂ that matches its first two entries. When they do not span, the span is a plane: b must be a combination of the independent columns.',
    solution:`<p>Step 1. v₃ − (${fs(al)})v₁ − (${fs(be)})v₂ = (0, 0, h − ${fsp(h0)}), and v₁, v₂ already give pivots in rows 1–2 (${fs(v1[0])}·${fsp(v2[1])} − ${fsp(v1[1])}·${fsp(v2[0])} ≠ 0). So row reducing [v₁ v₂ v₃] leaves h − ${fsp(h0)} as the third pivot: for h ≠ ${fs(h0)} there are 3 pivots and the columns span ℝ³; at h = ${fs(h0)} there are only 2.</p><p>Step 2. At h = ${fs(h0)}: v₃ = ${fs(al)}v₁ ${be<0?'−':'+'} ${fs(Math.abs(be))}v₂, so Span{v₁,v₂,v₃} = Span{v₁,v₂} (a plane).</p><p>Step 3. b = c₁v₁ + c₂v₂: the first two rows give ${fs(v1[0])}c₁ + ${fsp(v2[0])}c₂ = ${fs(b1)}, ${fs(v1[1])}c₁ + ${fsp(v2[1])}c₂ = ${fs(b2)} ⇒ c₁ = ${fs(c1)}, c₂ = ${fs(c2)}. The third row forces k = ${fs(c1)}·${fsp(v1[2])} + ${fsp(c2)}·${fsp(v2[2])} = ${fs(k0)}.</p>`,
    _d:{v1, v2, w, b1, b2} };
}),
);
// ---------------- 54-2
G['54-2'].push(
mkH('54-2-hard-dep-r4','54-2',1,r=>{
  const v1=rvec(r,4,-3,3), v2=rvec(r,4,-3,3); const p=r.int(0,3); const rest=[0,1,2,3].filter(i=>i!==p);
  need(rank(rest.map(i=>[v1[i],v2[i]]))===2);
  const al=rnz(r,-3,3), be=rnz(r,-3,3); const w=v1.map((x,i)=>al*x+be*v2[i]); need(maxAbs([w])<=12);
  const h0=w[p]; const R = rref(rest.map(i=>[v1[i],v2[i],w[i]])).R;
  return { prompt:`<p>Let v₁ = ${col(v1)}, v₂ = ${col(v2)}, v₃ = ${matS(w.map((x,i)=>[i===p?'h':fs(x)]))} in ℝ⁴.</p><p>Find the value of h for which {v₁, v₂, v₃} is linearly dependent, and for that h write v₃ = c₁v₁ + c₂v₂. Enter h, c₁, c₂.</p>`,
    kind:'list', answer:[h0, al, be], hint:'v₁, v₂ are not multiples, so dependence means v₃ ∈ Span{v₁, v₂}: solve with the rows that do not contain h, then the h-row fixes h.',
    solution:`<p>Step 1. v₁ and v₂ are not multiples of each other, so {v₁,v₂,v₃} is dependent ⇔ c₁v₁ + c₂v₂ = v₃ is consistent.</p><p>Step 2. The three equations without h (rows ${rest.map(i=>i+1).join(', ')}): [v₁ v₂ | v₃] ~ ${mat(R,2)} ⇒ c₁ = ${fs(al)}, c₂ = ${fs(be)} (unique).</p><p>Step 3. Row ${p+1} then requires h = ${fs(al)}·${fsp(v1[p])} + ${fsp(be)}·${fsp(v2[p])} = ${fs(h0)}. For other h the system is inconsistent and the set is independent.</p><p>Dependence relation: ${fs(al)}v₁ ${be<0?'−':'+'} ${fs(Math.abs(be))}v₂ − v₃ = 0.</p>`,
    _d:{v1, v2, w, p} };
}),
mkH('54-2-hard-std-3d','54-2',2,r=>{
  const U=randUnimod(r,3,3); const P=[rvec(r,3,-4,4),rvec(r,3,-4,4)]; const Ui=inv(U); const A=fmul(P,Ui); need(maxAbs(A)<=12);
  need(A.flat().filter(x=>x.isZero()).length<=2);
  return { prompt:`<p>T : ℝ³ → ℝ² is linear with</p><p>T${col(colOf(U,0))} = ${col(colOf(P,0))}, T${col(colOf(U,1))} = ${col(colOf(P,1))}, T${col(colOf(U,2))} = ${col(colOf(P,2))}.</p><p>Find the standard matrix A of T. Enter its entries row by row (6 numbers).</p>`,
    kind:'list', answer: ansL(A.flat()), hint:'Write each eⱼ as a combination of the given inputs (row reduce [U | I], U = [u₁ u₂ u₃]) and use linearity: column j of A is T(eⱼ).',
    solution:`<p>Step 1. Put the inputs in U = ${mat(U)} and the outputs in P = [T(u₁) T(u₂) T(u₃)] = ${mat(P)}.</p><p>Step 2. Row reduce [U | I] ~ [I | W] with W = ${mat(Ui)}. Column j of W holds the weights with eⱼ = w₁ⱼu₁ + w₂ⱼu₂ + w₃ⱼu₃.</p><p>Step 3. By linearity T(eⱼ) = w₁ⱼT(u₁) + w₂ⱼT(u₂) + w₃ⱼT(u₃) = P·(column j of W). So A = [T(e₁) T(e₂) T(e₃)] = ${mat(A)}. (Check: A·u₁ = ${tup(fmv(A,colOf(U,0)))} = T(u₁).)</p>`, _d:{U, P} };
}),
mkH('54-2-hard-onto-h','54-2',3,r=>{
  const wide = r.bool(); const r1=rvec(r,4,-3,3), r2=rvec(r,4,-3,3); need(rank([r1,r2])===2);
  const al=rnz(r,-2,2), be=rnz(r,-2,2), p=r.int(0,3); const w=r1.map((x,i)=>al*x+be*r2[i]); need(maxAbs([w])<=10);
  const h0=w[p]; const r3=h=>w.map((x,i)=>i===p?h:x); need(rank([r1,r2,r3(h0+1)])===3);
  const ord=r.shuffle([0,1,2]); const rowsS=[r1.map(fs),r2.map(fs),w.map((x,i)=>i===p?'h':fs(x))];
  const disp=ord.map(i=>rowsS[i]); const A = wide? disp : T_(disp);
  const pos = k => ord.indexOf(k)+1; const what = wide?'row':'column';
  const sym = wide ? 'R' : 'a'; const nmv = k => sym+sub(pos(k));
  return { prompt: wide ? `<p>T : ℝ⁴ → ℝ³ is T(x) = Ax with A = ${matS(A)}.</p><p>For which value of h is T NOT onto ℝ³?</p>` : `<p>T : ℝ³ → ℝ⁴ is T(x) = Ax with A = ${matS(A)}.</p><p>For which value of h is T NOT one-to-one?</p>`,
    kind:'num', answer:h0, hint: wide?'Onto ⇔ a pivot in every row ⇔ 3 pivots. Find the combination of the two h-free rows that matches the h-row.':'One-to-one ⇔ a pivot in every column ⇔ the columns are independent.',
    solution:`<p>Step 1. ${wide?'T is onto ⇔ A has a pivot in every row ⇔ A has 3 pivots. (T is never one-to-one: 4 columns, at most 3 pivots.)':'T is one-to-one ⇔ A has a pivot in every column ⇔ its columns are independent. (T is never onto ℝ⁴: only 3 columns.)'}</p><p>Step 2. The ${what}s ${nmv(0)} and ${nmv(1)} are independent, and ${nmv(2)} − (${fs(al)})${nmv(0)} − (${fs(be)})${nmv(1)} has every entry 0 except entry ${p+1}, which is h − ${fsp(h0)}.</p><p>Step 3. So the number of pivots drops to 2 exactly when h = ${fs(h0)}; for every other h there are 3 pivots. Answer: h = ${fs(h0)}.</p>`,
    _d:{r1, r2, w, p, ord, wide} };
}),
);
// ---------------- 54-3
G['54-3'].push(
mkH('54-3-hard-matrix-eq','54-3',2,r=>{
  const form=r.pick(['AXBXC','XAXBC','invsum','conj','tinv']);
  const m2=()=>[rvec(r,2,-4,4),rvec(r,2,-4,4)]; const A=m2(), B=m2(), C=m2();
  const okd = d => !d.isZero() && d.isInt() && Math.abs(d.n)<=3;
  let X, eq, st;
  if(form==='AXBXC' || form==='XAXBC'){ const D=A.map((row,i)=>row.map((x,j)=>x-B[i][j])); need(okd(det(D))); const Di=inv(D);
    if(form==='AXBXC'){ X=fmul(Di,C); eq='AX = BX + C'; st=`AX − BX = C ⇒ (A − B)X = C (X factors out on the RIGHT). A − B = ${mat(D)}, (A − B)⁻¹ = ${mat(Di)}. Multiply on the LEFT: X = (A − B)⁻¹C = ${mat(X)}.`; }
    else { X=fmul(C,Di); eq='XA = XB + C'; st=`XA − XB = C ⇒ X(A − B) = C (X factors out on the LEFT). A − B = ${mat(D)}, (A − B)⁻¹ = ${mat(Di)}. Multiply on the RIGHT: X = C(A − B)⁻¹ = ${mat(X)}.`; } }
  else if(form==='invsum'){ need(okd(det(B))); const Bi=inv(B); X=Bi.map((row,i)=>row.map((x,j)=>x.sub(A[i][j]))); eq='(A + X)⁻¹ = B';
    st=`Invert both sides: A + X = B⁻¹. B⁻¹ = ${mat(Bi)}. X = B⁻¹ − A = ${mat(X)}.`; }
  else if(form==='conj'){ need(okd(det(A))); const Ai=inv(A); X=fmul(fmul(A,B),Ai); eq='A⁻¹XA = B';
    st=`Multiply by A on the left and A⁻¹ on the right: X = ABA⁻¹. A⁻¹ = ${mat(Ai)}, AB = ${mat(imul(A,B))}, X = (AB)A⁻¹ = ${mat(X)}.`; }
  else { need(okd(det(A)) && okd(det(B))); const At=T_(A), Ati=inv(At), Bi=inv(B); X=fmul(Ati,Bi); eq='(AᵀX)⁻¹ = B';
    st=`Invert: AᵀX = B⁻¹, so X = (Aᵀ)⁻¹B⁻¹. Aᵀ = ${mat(At)}, (Aᵀ)⁻¹ = ${mat(Ati)}, B⁻¹ = ${mat(Bi)}, X = ${mat(X)}.`; }
  need(X.flat().some(x=>!x.isZero()));
  return { prompt:`<p>A = ${mat(A)}, B = ${mat(B)}, C = ${mat(C)}. Solve ${eq} for the 2×2 matrix X (all matrices invertible where needed). Enter X row by row.</p>`,
    kind:'list', answer: ansL(X.flat()), hint:'Isolate X algebraically FIRST, keeping track of left vs right multiplication (matrices do not commute), then compute.',
    solution:`<p>${st}</p>`, _d:{form, A, B, C} };
}),
mkH('54-3-hard-inv-h','54-3',1,r=>{
  const M=Array.from({length:3},()=>rvec(r,3,-3,3)); const i=r.int(0,2), j=r.int(0,2);
  const Ah = h => M.map((row,a)=>row.map((x,b)=>a===i&&b===j?h:x));
  const MP = M.map((row,a)=>row.map((x,b)=>a===i&&b===j?[0,1]:[x])); const E=expandH(MP,i); need(E.p.length===2);
  const h0 = E.p[0].neg().div(E.p[1]); need(h0.isInt() && Math.abs(h0.n)<=8);
  const dl = r.pick([1,-1,2,-2]); const h1=h0.n+dl; const A1=Ah(h1); const D1=det(A1); const Ai=inv(A1);
  const ii=r.int(0,2), jj=r.int(0,2); need(!Ai[ii][jj].isZero() || r.int(0,4)===0);
  const minor = A1.filter((_,a)=>a!==jj).map(row=>row.filter((_,b)=>b!==ii)); const cof = det(minor).mul((ii+jj)%2?-1:1);
  return { prompt:`<p>A(h) = ${matS(M.map((row,a)=>row.map((x,b)=>a===i&&b===j?'h':x)))}.</p><p>(1) Find the value h₀ for which A(h) is NOT invertible. (2) For h = ${fs(h1)}, find the (${ii+1}, ${jj+1}) entry of A⁻¹. Enter h₀, then the entry.</p>`,
    kind:'list', answer:[ans(h0), ans(Ai[ii][jj])], hint:'Row reduce with the h-free rows as pivot rows; the h-row ends as h − h₀ in one column. For one entry of A⁻¹, column j of A⁻¹ solves Ax = eⱼ.',
    solution:`<p>Step 1. Use the two rows other than row ${i+1} as pivot rows: with row ${i+1} and column ${j+1} deleted they have two pivots, so they clear row ${i+1} in both columns other than column ${j+1}. Row ${i+1} is left with the single entry h − ${fsp(h0)} in column ${j+1}, so A(h) has 3 pivots (invertible) ⇔ h ≠ ${fs(h0)}.</p><p>Step 2. At h = ${fs(h1)}, column ${jj+1} of A⁻¹ is the solution x of Ax = e<sub>${jj+1}</sub>. Row reducing [A | e<sub>${jj+1}</sub>] ~ [I | x] gives x = ${tup(Ai.map(row=>row[jj]))}.</p><p>Step 3. The (${ii+1}, ${jj+1}) entry of A⁻¹ is entry ${ii+1} of x: ${fs(Ai[ii][jj])}.</p>`,
    _d:{M, i, j, h1, ii, jj} };
}),
mkH('54-3-hard-elem-recover','54-3',3,r=>{
  const ops=[]; for(let k=0;k<4;k++) ops.push(randOp(r,3)); need(ops.some(o=>o.t==='add') && ops.some(o=>o.t!=='add'));
  let E=toF(eyeI(3)); for(const o of ops) E=applyOp(E,o);
  const invO = o => o.t==='add'?Object.assign({},o,{k:-o.k}):o.t==='swap'?o:Object.assign({},o,{k:F1.div(F.of(o.k))});
  let X=toF(eyeI(3)); const trail=[]; for(const o of ops.slice().reverse()){ const io=invO(o); X=applyOp(X,io); trail.push(`${opS(io)}: ${mat(X)}`); }
  need(fmul(E,X).every((row,i)=>row.every((x,j)=>x.eq(i===j?1:0))));
  need(X.flat().filter(x=>x.isZero()).length<=5);
  return { prompt:`<p>Applying the row operations</p><p>${ops.map((o,k)=>`(${k+1}) ${opS(o)}`).join('; ')}</p><p>to a 3×3 matrix A, in this order, produces I₃. Find A. Enter it row by row (9 numbers).</p>`,
    kind:'list', answer: ansL(X.flat()), hint:'E₄E₃E₂E₁A = I ⇒ A = E₁⁻¹E₂⁻¹E₃⁻¹E₄⁻¹: start from I and UNDO the operations in reverse order.',
    solution:`<p>Step 1. Each operation is left-multiplication by an elementary matrix: E₄E₃E₂E₁A = I, so A = E₁⁻¹E₂⁻¹E₃⁻¹E₄⁻¹·I.</p><p>Step 2. Apply the inverse operations to I, last one first:</p><p>${trail.join('<br>')}</p><p>Step 3. A = ${mat(X)}.</p>`,
    _d:{ops:ops.map(opNum)} };
}),
);
// ---------------- 54-4
G['54-4'].push(
mkH('54-4-hard-quad4','54-4',3,r=>{
  const M=Array.from({length:4},()=>rvec(r,4,-3,3)); for(let z=0;z<5;z++) M[r.int(0,3)][r.int(0,3)]=0;
  const i1=r.int(0,3), i2=(i1+r.int(1,3))%4, j1=r.int(0,3), j2=(j1+r.int(1,3))%4;
  const isH=(a,b)=>(a===i1&&b===j1)||(a===i2&&b===j2);
  const MP=M.map((row,a)=>row.map((x,b)=>isH(a,b)?[0,1]:[x]));
  let best=0,bz=-1; for(let a=0;a<4;a++){ const z=MP[a].filter(e=>e.length===1&&e[0]===0).length; if(z>bz){bz=z;best=a;} }
  const E=expandH(MP,best); need(E.p.length===3);
  const rt=intRoots(E.p[2],E.p[1],E.p[0]); need(rt && rt[0]!==rt[1] && rt.every(x=>Math.abs(x)<=8));
  return { prompt:`<p>Find all values of h for which A = ${matS(M.map((row,a)=>row.map((x,b)=>isH(a,b)?'h':x)))} is NOT invertible.</p>`,
    kind:'list', unordered:true, answer:rt, hint:'Expand along the row with the most zeros; det A is a quadratic in h.',
    solution:`<p>Step 1. Using cofactors, ${E.html}.</p><p>Step 2. Factor: ${pS(E.p)} = ${fs(E.p[2])}(h ${rt[0]<0?'+':'−'} ${Math.abs(rt[0])})(h ${rt[1]<0?'+':'−'} ${Math.abs(rt[1])}).</p><p>Step 3. A is singular ⇔ det A = 0 ⇔ h = ${fs(rt[0])} or h = ${fs(rt[1])}.</p>`,
    _d:{M, pos:[[i1,j1],[i2,j2]]} };
}),
mkH('54-4-hard-det-chain','54-4',2,r=>{
  const n=r.pick([3,4]); const a=rnz(r,-4,4), b=rnz(r,-3,3);
  const ops=[]; for(let k=0;k<3;k++) ops.push(randOp(r,n)); need(ops.some(o=>o.t!=='add'));
  let dC=fr(a); const why=[]; for(const o of ops){ if(o.t==='swap'){ dC=dC.neg(); why.push(`${opS(o)}: ×(−1)`); } else if(o.t==='add') why.push(`${opS(o)}: no change`); else { dC=dC.mul(o.k); why.push(`${opS(o)}: ×${fsp(o.k)}`); } }
  const s = r.pick([2,-1,3,-2,fr(1,2)]);
  const fac = r.shuffle([{M:'C',t:r.bool(),e:r.pick([1,-1,2])},{M:'B',t:r.bool(),e:r.pick([1,-1,2,-2])},{M:'A',t:r.bool(),e:r.pick([1,-1,-2,3])}]);
  const dv = {A:fr(a), B:fr(b), C:dC};
  let val = fpow(s,n); fac.forEach(f=>{ val = val.mul(fpow(dv[f.M],f.e)); });
  const fS = f => f.t ? (f.e===1?`${f.M}ᵀ`:`(${f.M}ᵀ)${hExp(f.e)}`) : `${f.M}${hExp(f.e)}`;
  return { prompt:`<p>A and B are ${n}×${n} matrices with det A = ${fs(a)} and det B = ${fs(b)}. The matrix C is obtained from A by the row operations ${ops.map(opS).join(', then ')}.</p><p>Compute det(${fsp(s)}·${fac.map(fS).join('')}).</p>`,
    kind:'num', answer: ans(val), hint:'Track det C through the row operations, then use det(cM) = cⁿdet M, det Mᵀ = det M, det M⁻¹ = 1/det M, det(MN) = det M·det N.',
    solution:`<p>Step 1. det C: ${why.join('; ')} ⇒ det C = ${fs(dC)}.</p><p>Step 2. det(${fsp(s)}·M) = ${fsp(s)}${sup(n)}·det M = ${fs(fpow(s,n))}·det M for ${n}×${n} M; transposes do not change determinants; powers multiply.</p><p>Step 3. ${fac.map(f=>`det(${fS(f)}) = ${fsp(dv[f.M])}${f.e===1?'':sup(f.e)} = ${fs(fpow(dv[f.M],f.e))}`).join('; ')}.</p><p>Step 4. Product: ${fs(fpow(s,n))}·${fac.map(f=>fsp(fpow(dv[f.M],f.e))).join('·')} = ${fs(val)}.</p>`,
    _d:{n, a, b, ops:ops.map(opNum), s:F.of(s).toNum(), fac} };
}),
mkH('54-4-hard-image-vol','54-4',4,r=>{
  const dim=r.pick([2,3]);
  if(dim===3){ const P=Array.from({length:4},()=>rvec(r,3,-3,3)); const Eg=[1,2,3].map(k=>P[k].map((x,i)=>x-P[0][i]));
    const dE=det(Eg); need(!dE.isZero() && Math.abs(dE.n)<=30); const A=[rvec(r,3,-2,2),rvec(r,3,-2,2),rvec(r,3,-2,2)]; const dA=det(A); need(!dA.isZero() && Math.abs(dA.n)<=8);
    const vol=dE.abs().mul(dA.abs()).div(6);
    return { prompt:`<p>S is the tetrahedron with vertices ${P.map(tup).join(', ')}. Let T(x) = Ax with A = ${mat(A)}. Find the volume of T(S).</p>`, kind:'num', answer: ans(vol),
      hint:'vol(tetrahedron) = |det[edge vectors]|/6, and a linear map multiplies volumes by |det A|.',
      solution:`<p>Step 1. Edge vectors from ${tup(P[0])}: ${Eg.map(tup).join(', ')}; det = ${fs(dE)}, so vol(S) = |${fs(dE)}|/6 = ${fs(dE.abs().div(6))}.</p><p>Step 2. det A = ${fs(dA)}.</p><p>Step 3. vol(T(S)) = |det A|·vol(S) = ${fs(dA.abs())}·${fs(dE.abs().div(6))} = ${fs(vol)}.</p>`, _d:{dim, P, A} }; }
  const P=Array.from({length:3},()=>rvec(r,2,-4,4)); const Eg=[1,2].map(k=>P[k].map((x,i)=>x-P[0][i])); const dE=det(Eg); need(!dE.isZero());
  const A=[rvec(r,2,-3,3),rvec(r,2,-3,3)], B=[rvec(r,2,-3,3),rvec(r,2,-3,3)]; const dA=det(A), dB=det(B); need(!dA.isZero() && !dB.isZero());
  const area=dE.abs().mul(dA.abs()).mul(dB.abs()).div(2);
  return { prompt:`<p>S is the triangle with vertices ${P.map(tup).join(', ')}. T(x) = A(Bx) with A = ${mat(A)} and B = ${mat(B)}. Find the area of T(S).</p>`, kind:'num', answer: ans(area),
    hint:'Area of a triangle = |det[edge vectors]|/2; T has standard matrix AB and det(AB) = det A·det B.',
    solution:`<p>Step 1. Edges from ${tup(P[0])}: ${Eg.map(tup).join(', ')}; det = ${fs(dE)}, area(S) = ${fs(dE.abs().div(2))}.</p><p>Step 2. T has matrix AB with det(AB) = det A·det B = (${fs(dA)})(${fs(dB)}) = ${fs(dA.mul(dB))}.</p><p>Step 3. area(T(S)) = |det AB|·area(S) = ${fs(dA.mul(dB).abs())}·${fs(dE.abs().div(2))} = ${fs(area)}.</p>`, _d:{dim, P, A, B} };
}),
);
// ---------------- 54-5
G['54-5'].push(
mkH('54-5-hard-nul-h','54-5',1,r=>{
  const r1=rvec(r,4,-3,3), r2=rvec(r,4,-3,3); need(r1[0]*r2[1]-r1[1]*r2[0]!==0);
  const al=rnz(r,-2,2), be=rnz(r,-2,2); const w=r1.map((x,i)=>al*x+be*r2[i]); const p=r.int(0,3); const h0=w[p]; need(maxAbs([w])<=10);
  const Ah=h=>[r1,r2,w.map((x,i)=>i===p?h:x)]; need(rank(Ah(h0+1))===3);
  const s=rnz(r,-3,3), t=rnz(r,-3,3); const {R}=rref(Ah(h0));
  const x1=R[0][2].mul(s).add(R[0][3].mul(t)).neg(), x2=R[1][2].mul(s).add(R[1][3].mul(t)).neg();
  const u=[R[0][2].neg(),R[1][2].neg(),F1,F0], v=[R[0][3].neg(),R[1][3].neg(),F0,F1];
  return { prompt:`<p>A = ${matS(Ah('h').map(row=>row.map(x=>typeof x==='string'?x:fs(x))))}.</p><p>(1) Find the value h₀ for which rank A &lt; 3. (2) For h = h₀, write Nul A in parametric vector form with free variables x₃, x₄ and give the vector of Nul A with x₃ = ${fs(s)}, x₄ = ${fs(t)}. Enter h₀, then x₁, x₂ of that vector.</p>`,
    kind:'list', answer:[h0, ans(x1), ans(x2)], hint:'Row 3 minus a combination of rows 1, 2 leaves only (h − h₀) in one entry. Then RREF and parametric form.',
    solution:`<p>Step 1. R₃ − (${fs(al)})R₁ − (${fs(be)})R₂ = (h − ${fsp(h0)})e<sub>${p+1}</sub>, and R₁, R₂ are independent. So A has 3 pivots unless h = ${fs(h0)}, where it has only 2 pivots and hence 2 free variables.</p><p>Step 2. At h = ${fs(h0)}: A ~ ${mat(R)}.</p><p>Step 3. Nul A = {x₃u + x₄v} with u = ${tup(u)}, v = ${tup(v)}.</p><p>Step 4. x = (${fs(s)})u + (${fs(t)})v = ${tup([x1,x2,F.of(s),F.of(t)])}.</p>`,
    _d:{r1, r2, w, p, s, t} };
}),
mkH('54-5-hard-col-k','54-5',3,r=>{
  const {A}=randRank(r,4,5,3,6); const y=rvec(r,5,-2,2); const b0=imv(A,y); const p=r.int(0,3);
  need(rank(A.map((row,i)=>row.concat([i===p?1:0])))===4); need(maxAbs([b0])<=15);
  const k0=b0[p]; const z=intScale(nullBasis(T_(A)).vecs[0]); need(z[p]!==0);
  const R=rref(A.map((row,i)=>row.concat([b0[i]]))); const pv=Array(5).fill(F0); R.piv.forEach((pc,i)=>{ pv[pc]=R.R[i][5]; });
  const bS=b0.map((x,i)=>i===p?'k':fs(x));
  return { prompt:`<p>A = ${mat(A)}, b = ${matS(bS.map(x=>[x]))}.</p><p>(1) Find k such that b ∈ Col A. (2) For that k, find the solution of Ax = b in which every free variable is 0. Enter k, then x₁,…,x₅.</p>`,
    kind:'list', answer:[k0].concat(ansL(pv)), hint:'A has only 3 pivots for 4 rows, so row reducing [A | b] with b general leaves one zero row whose augmented entry z·b must be 0. Then row reduce [A | b].',
    solution:`<p>Step 1. Row reducing, A has pivot columns ${R.piv.map(j=>j+1).join(', ')}: 3 pivots for 4 rows, so [A | b] reduces to a zero row on the left whose augmented entry is the combination z·b with z = ${tup(z)} (the row combination z₁R₁ + ⋯ + z₄R₄ of A that is 0). b ∈ Col A exactly when that entry is 0.</p><p>Step 2. b ∈ Col A ⇔ z·b = 0: ${lin([z.reduce((s2,zi,i)=>i===p?s2:s2+zi*b0[i],0), z[p]],['','k'])} = 0 ⇒ k = ${fs(k0)}.</p><p>Step 3. With k = ${fs(k0)}: [A | b] ~ ${mat(R.R,5)}. Setting the free variables to 0 gives x = ${tup(pv)}.</p>`,
    _d:{A, b0, p} };
}),
mkH('54-5-hard-kernel-poly','54-5',2,r=>{
  const a=r.int(-3,3); let b=r.int(-3,3); need(b!==a); const c=r.int(-3,3); need(2*c!==a+b);
  const rho=fr(c).add(fr((c-a)*(c-b),2*c-a-b));
  const M=[[1,a,a*a,a*a*a],[1,b,b*b,b*b*b],[0,1,2*c,3*c*c]]; need(rank(M)===3);
  const pc = pmul(pmul([-a,1],[-b,1]),[rho.neg(),F1]);
  return { prompt:`<p>Define T : ℙ₃ → ℝ³ by T(p) = (p(${fs(a)}), p(${fs(b)}), p′(${fs(c)})). T is linear and its kernel is one-dimensional. Find the polynomial in ker T whose t³-coefficient is 1; enter its coefficients of 1, t, t².</p>`,
    kind:'list', answer: ansL(pc.slice(0,3)), hint:'p(a) = p(b) = 0 forces p = (t − a)(t − b)(t − ρ) when monic; the derivative condition fixes ρ.',
    solution:`<p>Step 1. In the basis {1, t, t², t³}, T has matrix ${mat(M)} with 3 pivots: one free variable, so the kernel is a single line, and a pivot in every row, so the range is all of ℝ³.</p><p>Step 2. p ∈ ker T ⇒ p(${fs(a)}) = p(${fs(b)}) = 0, so a monic cubic in the kernel is p = (t ${a<0?'+':'−'} ${Math.abs(a)})(t ${b<0?'+':'−'} ${Math.abs(b)})(t − ρ).</p><p>Step 3. p′(${fs(c)}) = (c − b)(c − ρ) + (c − a)(c − ρ) + (c − a)(c − b) with c = ${fs(c)}: (${fs(2*c-a-b)})(${fs(c)} − ρ) + ${fsp((c-a)*(c-b))} = 0 ⇒ ρ = ${fs(rho)}.</p><p>Step 4. Expanding, p(t) = ${poly(pc)}: coefficients ${tup(pc.slice(0,3))}.</p>`,
    _d:{a, b, c} };
}),
);
// ---------------- 54-6
G['54-6'].push(
mkH('54-6-hard-cob-poly','54-6',3,r=>{
  const PB=randUnimod(r,3,3), PC=randUnimod(r,3,3); const P=fmul(inv(PC),PB); need(maxAbs(P)<=9);
  const x=rvec(r,3,-3,3); need(x.filter(v=>v).length>=2); const y=fmv(P,x);
  const bp=j=>poly(colOf(PB,j)), cp=j=>poly(colOf(PC,j));
  return { prompt:`<p>In ℙ₂ let B = {${[0,1,2].map(bp).join(', ')}} and C = {${[0,1,2].map(cp).join(', ')}}. A polynomial p has [p]<sub>B</sub> = ${tup(x)}. Find [p]<sub>C</sub>.</p>`,
    kind:'list', answer: ansL(y), hint:'Column j of P_{C←B} is [bⱼ]_C: row reduce [c₁ c₂ c₃ | b₁ b₂ b₃] (coefficient vectors) to [I | P_{C←B}], then [p]_C = P_{C←B}[p]_B.',
    solution:`<p>Step 1. Coefficient vectors (1, t, t²): [c₁ c₂ c₃ | b₁ b₂ b₃] = ${mat(PC.map((row,i)=>row.concat(PB[i])),3)}.</p><p>Step 2. Row reduce to [I | P<sub>C←B</sub>]: P<sub>C←B</sub> = ${mat(P)}.</p><p>Step 3. [p]<sub>C</sub> = P<sub>C←B</sub>${col(x)} = ${tup(y)}. (Check: p = ${poly(fmv(PB,x))} in both bases.)</p>`,
    _d:{PB, PC, x} };
}),
mkH('54-6-hard-basis-h','54-6',1,r=>{
  const v1=rvec(r,3,-3,3), v2=rvec(r,3,-3,3); const p=r.int(0,2); const rest=[0,1,2].filter(i=>i!==p);
  need(v1[rest[0]]*v2[rest[1]]-v1[rest[1]]*v2[rest[0]]!==0);
  const al=rnz(r,-2,2), be=rnz(r,-2,2); const w=v1.map((x,i)=>al*x+be*v2[i]); need(maxAbs([w])<=9); const h0=w[p];
  const VP=[0,1,2].map(i=>[[v1[i]],[v2[i]],i===p?[0,1]:[w[i]]]); const E=expandH(VP,p);
  const h1=h0+r.pick([1,-1,2,-2]); const V1=[0,1,2].map(i=>[v1[i],v2[i],i===p?h1:w[i]]);
  const c=rvec(r,3,-3,3); need(c.filter(v=>v).length>=2); const xv=imv(V1,c);
  return { prompt:`<p>B = {b₁, b₂, b₃} with b₁ = ${col(v1)}, b₂ = ${col(v2)}, b₃ = ${matS(w.map((x,i)=>[i===p?'h':fs(x)]))}.</p><p>(1) Find the value h₀ for which B is NOT a basis of ℝ³. (2) Take h = ${fs(h1)} and x = ${col(xv)}; find [x]<sub>B</sub>. Enter h₀, then the three coordinates.</p>`,
    kind:'list', answer:[h0].concat(c), hint:'Basis of ℝ³ ⇔ det[b₁ b₂ b₃] ≠ 0. Coordinates: solve [b₁ b₂ b₃]c = x.',
    solution:`<p>Step 1. det[b₁ b₂ b₃]: ${E.html}; zero only at h = ${fs(h0)} (then b₃ = ${fs(al)}b₁ ${be<0?'−':'+'} ${fs(Math.abs(be))}b₂).</p><p>Step 2. At h = ${fs(h1)}: [b₁ b₂ b₃ | x] = ${aug(V1,xv)} ~ ${aug(eyeI(3),c)}.</p><p>Step 3. [x]<sub>B</sub> = ${tup(c)}.</p>`,
    _d:{v1, v2, w, p, h1, xv} };
}),
mkH('54-6-hard-dims','54-6',2,r=>{
  const tpl=r.pick(['nulT','sum','rows','maxB','trivT']); let m=r.int(3,8), n=r.int(3,9), k=0, rk=0, pp=0, ansv, txt, why;
  if(tpl==='nulT'){ k=r.int(0,n-1); rk=n-k; need(rk>=1 && rk<=Math.min(m,n)); ansv=m-rk; txt=`A is ${m}×${n} and the equation Ax = 0 has exactly ${k} free variable${k===1?'':'s'}. Find dim Nul Aᵀ.`;
    why=`Free variables = dim Nul A = ${k}, so rank A = ${n} − ${k} = ${rk}. Aᵀ is ${n}×${m} with the same rank, so dim Nul Aᵀ = ${m} − ${rk} = ${ansv}.`; }
  else if(tpl==='sum'){ rk=r.int(1,Math.min(m,n)); ansv=(n-rk)+(m-rk); txt=`A is ${m}×${n} with dim Row A = ${rk}. Find dim Nul A + dim Nul Aᵀ.`;
    why=`rank A = dim Row A = ${rk}. dim Nul A = ${n} − ${rk} = ${n-rk}; dim Nul Aᵀ = ${m} − ${rk} = ${m-rk}; total ${ansv}.`; }
  else if(tpl==='rows'){ k=r.int(1,n-1); ansv=n-k; m=ansv; txt=`A has ${n} columns, the equation Ax = b is consistent for every b ∈ ℝᵐ, and dim Nul A = ${k}. How many rows m does A have?`;
    why=`rank A = ${n} − ${k} = ${ansv} (rank theorem). Consistent for every b ⇔ a pivot in every row ⇔ rank A = m. So m = ${ansv}.`; }
  else if(tpl==='maxB'){ rk=r.int(1,Math.min(m,n)); pp=r.int(2,7); need(n-rk>=1); ansv=Math.min(n-rk,pp); txt=`A is ${m}×${n} with rank ${rk}, B is ${n}×${pp}, and AB = 0 (zero matrix). What is the largest possible rank of B?`;
    why=`AB = 0 ⇔ every column of B lies in Nul A, which has dimension ${n} − ${rk} = ${n-rk}. So Col B ⊆ Nul A and B has ${pp} columns: rank B ≤ min(${n-rk}, ${pp}) = ${ansv}, attained by putting independent vectors of Nul A in B.`; }
  else { m=r.int(2,6); n=r.int(m,9); ansv=n-m; txt=`A is ${m}×${n} and the equation Aᵀy = 0 has only the trivial solution. Find dim Nul A.`;
    why=`Aᵀ (${n}×${m}) has independent columns ⇒ rank Aᵀ = ${m} = rank A. dim Nul A = ${n} − ${m} = ${ansv}.`; }
  return { prompt:`<p>${txt}</p>`, kind:'num', answer:ansv, hint:'rank A = rank Aᵀ = dim Row A = dim Col A; rank + dim Nul = number of COLUMNS (for A and for Aᵀ separately).',
    solution:`<p>${why}</p>`, _d:{tpl, m, n, k, rk, pp} };
}),
);
// ---------------- 54-7
G['54-7'].push(
mkH('54-7-hard-diag-h','54-7',3,r=>{
  const pm=r.shuffle([0,1,2]); const Pm=pm.map(i=>eyeI(3)[i]); const sg=[0,1,2].map(()=>r.pick([1,-1]));
  const l=r.int(-2,2), u12=r.int(-2,2), u13=r.int(-2,2), u23=rnz(r,-2,2);
  const DL=[[sg[0],0,0],[0,sg[1],0],[0,l*sg[2],sg[2]]], U=[[1,u12,u13],[0,1,u23],[0,0,1]];
  const S=imul(imul(Pm,DL),U); const Si=inv(S).map(row=>row.map(x=>x.n));
  const a=r.int(-3,3); const b=r.int(-3,3); need(b!==a); const c=rnz(r,-3,3); const h0=r.int(-4,4);
  const A0=imul(imul(S,[[a,0,c],[0,a,0],[0,0,b]]),Si); const K=S.map(row=>Si[1].map(x=>row[0]*x));
  need(maxAbs(A0)<=9); const nzK=K.flat().filter(x=>x).length; need(nzK>=1 && nzK<=2);
  let off=0; for(let i=0;i<3;i++) for(let j=0;j<3;j++) if(i!==j && A0[i][j]!==0) off++; need(off>=4);
  const ent=(i,j,sh)=>[A0[i][j]-h0*K[i][j]-(i===j?sh:0), K[i][j]];
  const AS=A0.map((row,i)=>row.map((x,j)=>K[i][j]? lin([x-h0*K[i][j],K[i][j]],['','h']) : fs(x)));
  const AaS=A0.map((row,i)=>row.map((x,j)=>K[i][j]? lin([x-h0*K[i][j]-(i===j?a:0),K[i][j]],['','h']) : fs(x-(i===j?a:0))));
  const cp=pmul(pmul([a,-1],[a,-1]),[b,-1]);
  // a 2×2 minor of A − aI that equals c·(h − h0) with c ≠ 0
  let mS=''; for(const [r1,r2] of [[0,1],[0,2],[1,2]]) for(const [c1,c2] of [[0,1],[0,2],[1,2]]){ if(mS) break;
    const e=(i,j)=>ent(i,j,a); const mp=padd(pmul(e(r1,c1),e(r2,c2)),pscale(pmul(e(r1,c2),e(r2,c1)),-1)); if(mp.length===2) mS=`rows ${r1+1},${r2+1} and columns ${c1+1},${c2+1}: ${pS(mp)}`; }
  need(mS);
  const R0=rref(A0.map((row,i)=>row.map((x,j)=>x-(i===j?a:0)))).R;
  return { prompt:`<p>A = ${matS(AS)}.</p><p>A has a repeated eigenvalue λ₀ for every h. Find λ₀ and the value of h for which A is diagonalizable. Enter λ₀, then h.</p>`,
    kind:'list', answer:[a,h0], hint:'The characteristic polynomial does not depend on h. A is diagonalizable ⇔ dim Nul(A − λ₀I) = 2 ⇔ rank(A − λ₀I) = 1.',
    solution:`<p>Step 1. det(A − λI) = ${pS(cp,'λ')} = (${fs(a)} − λ)²(${fs(b)} − λ) (the h-terms cancel). Eigenvalues: λ₀ = ${fs(a)} (algebraic multiplicity 2) and ${fs(b)}.</p><p>Step 2. Diagonalizable ⇔ the eigenspace of λ₀ is 2-dimensional ⇔ rank(A − ${fsp(a)}I) = 1. A − ${fsp(a)}I = ${matS(AaS)}.</p><p>Step 3. Rank 1 needs every 2×2 minor to vanish; the minor from ${mS} vanishes only at h = ${fs(h0)}. At h = ${fs(h0)}: A − ${fsp(a)}I ~ ${mat(R0)} has rank 1, so dim E<sub>${fs(a)}</sub> = 2 and A is diagonalizable. For any other h the rank is 2: one eigenvector only, not diagonalizable.</p>`,
    _d:{A0, K, h0, a, b} };
}),
mkH('54-7-hard-power3','54-7',4,r=>{
  const P=randUnimod(r,3,3); const Pi=inv(P); const ev=r.sample([-2,-1,0,1,2,3],3); const D=[[ev[0],0,0],[0,ev[1],0],[0,0,ev[2]]];
  const A=fmul(fmul(P,D),Pi); need(maxAbs(A)<=9 && A.flat().filter(x=>x.isZero()).length<=3);
  const k=r.int(4,6); const Dk=D.map((row,i)=>row.map((x,j)=>i===j?Math.pow(x,k):0)); const Ak=fmul(fmul(P,Dk),Pi); const i=r.int(0,2), j=r.int(0,2);
  return { prompt:`<p>A = ${mat(A)}. Diagonalize A and compute the (${i+1}, ${j+1}) entry of A${sup(k)}.</p>`, kind:'num', answer: ans(Ak[i][j]),
    hint:'Find the three eigenvalues (characteristic polynomial) and eigenvectors, A = PDP⁻¹, A^k = PD^kP⁻¹.',
    solution:`<p>Step 1. det(A − λI) = ${pS(pmul(pmul([ev[0],-1],[ev[1],-1]),[ev[2],-1]),'λ')} ⇒ λ = ${ev.map(fs).join(', ')}.</p><p>Step 2. Eigenvectors (Nul(A − λI)): ${ev.map((e,t)=>`λ = ${fs(e)}: ${tup(colOf(P,t))}`).join('; ')}. P = ${mat(P)}, D = ${mat(D)}, P⁻¹ = ${mat(Pi)}.</p><p>Step 3. A${sup(k)} = PD${sup(k)}P⁻¹ with D${sup(k)} = ${mat(Dk)}: A${sup(k)} = ${mat(Ak)}. Entry (${i+1}, ${j+1}) = ${fs(Ak[i][j])}.</p>`,
    _d:{A, k, i, j} };
}),
mkH('54-7-hard-limit','54-7',4,r=>{
  const P=randUnimod(r,3,3); const Pi=inv(P); const sm=r.sample([fr(1,2),fr(-1,2),fr(1,3),fr(-1,3),fr(2,3),F0],2);
  const slot=r.int(0,2); const ev=[]; let t=0; for(let s=0;s<3;s++) ev.push(s===slot?F1:sm[t++]);
  const D=ev.map((e,i)=>ev.map((_,j)=>i===j?e:F0)); const A=fmul(fmul(P,D),Pi); need(maxAbs(A)<=6);
  const x=rvec(r,3,-4,4); const c=fmv(Pi,x); need(!c[slot].isZero() || r.int(0,9)===0);
  const lim=colOf(P,slot).map(v=>c[slot].mul(v));
  return { prompt:`<p>A = ${mat(A)} and x₀ = ${col(x)}. Find lim<sub>k→∞</sub> A<sup>k</sup>x₀.</p>`, kind:'list', answer: ansL(lim),
    hint:'Eigenvalues 1 and two of modulus < 1: write x₀ in the eigenvector basis; only the λ = 1 component survives.',
    solution:`<p>Step 1. Eigenvalues: ${ev.map(fs).join(', ')} (characteristic polynomial ${pS(pmul(pmul([ev[0],-1],[ev[1],-1]),[ev[2],-1]),'λ')}), with eigenvectors ${ev.map((e,s)=>`${fs(e)}: ${tup(colOf(P,s))}`).join('; ')}.</p><p>Step 2. x₀ = c₁v₁ + c₂v₂ + c₃v₃: solve P c = x₀ ⇒ c = ${tup(c)}.</p><p>Step 3. A<sup>k</sup>x₀ = Σ cᵢλᵢ<sup>k</sup>vᵢ; the terms with |λ| < 1 → 0, so the limit is ${fs(c[slot])}·${tup(colOf(P,slot))} = ${tup(lim)}.</p>`,
    _d:{A, x} };
}),
mkH('54-7-hard-charpoly-eval','54-7',1,r=>{
  const P=randUnimod(r,3,3); const Pi=inv(P); const ev=[r.int(-3,3),r.int(-3,3),r.int(-3,3)]; need(new Set(ev).size>=2);
  const A=fmul(fmul(P,ev.map((e,i)=>ev.map((_,j)=>i===j?e:0))),Pi); need(maxAbs(A)<=9 && A.flat().filter(x=>x.isZero()).length<=3);
  const p=r.int(-4,4), q=r.int(-6,6); const vals=ev.map(e=>e*e+p*e+q); const val=vals.reduce((s,v)=>s*v,1); need(val!==0);
  const cp=pmul(pmul([ev[0],-1],[ev[1],-1]),[ev[2],-1]);
  return { prompt:`<p>A = ${mat(A)}. Compute det(${lin([1,p,q],['A²','A','I'])}).</p>`, kind:'num', answer: val,
    hint:'If A has eigenvalues λᵢ then f(A) = A² + pA + qI has eigenvalues f(λᵢ), and det = product of eigenvalues.',
    solution:`<p>Step 1. det(A − λI) = ${pS(cp,'λ')} = −(λ ${ev[0]<0?'+':'−'} ${Math.abs(ev[0])})(λ ${ev[1]<0?'+':'−'} ${Math.abs(ev[1])})(λ ${ev[2]<0?'+':'−'} ${Math.abs(ev[2])}), so the eigenvalues are ${ev.map(fs).join(', ')}.</p><p>Step 2. f(λ) = ${lin([1,p,q],['λ²','λ',''])}: f(${ev.map(fs).join('), f(')}) = ${vals.map(fs).join(', ')} are the eigenvalues of f(A) (triangularize, or Av = λv ⇒ f(A)v = f(λ)v).</p><p>Step 3. det f(A) = ${vals.map(fsp).join('·')} = ${fs(val)}.</p>`,
    _d:{A, p, q} };
}),
);
// ---------------- 54-8
G['54-8'].push(
mkH('54-8-hard-diag-map','54-8',1,r=>{
  const al=r.int(-2,1), c=rnz(r,-3,3), k=r.pick([3,4]); const q=[r.int(-4,4),r.int(-4,4),rnz(r,-3,3)];
  const d=[q[0]+q[1]*c+q[2]*c*c, q[1]+2*q[2]*c, q[2]]; // Taylor coefficients at c
  const lam=[al,al+1,al+2]; const dk=d.map((x,j)=>x*Math.pow(lam[j],k));
  const tc=[[1],[-c,1],[c*c,-2*c,1]]; let out=[F0]; dk.forEach((x,j)=>{ out=padd(out,pscale(tc[j],x)); }); while(out.length<3) out.push(F0);
  const TE=[[al,-c,0],[0,al+1,-2*c],[0,0,al+2]];
  const bS=j=>j===0?'1':j===1?`(t ${c<0?'+':'−'} ${Math.abs(c)})`:`(t ${c<0?'+':'−'} ${Math.abs(c)})²`;
  return { prompt:`<p>T : ℙ₂ → ℙ₂ is T(p)(t) = ${al===0?'':fs(al)+'·p(t) + '}(t ${c<0?'+':'−'} ${Math.abs(c)})·p′(t). Find a basis of ℙ₂ in which T is diagonal and use it to compute T${sup(k)}(q) for q(t) = ${poly(q)}. Enter the coefficients of 1, t, t² of T${sup(k)}(q).</p>`,
    kind:'list', answer: ansL(out.slice(0,3)), hint:'Try p = (t − c)ʲ: T maps it to (α + j)(t − c)ʲ. Expand q in powers of (t − c), apply eigenvalues^k, expand back.',
    solution:`<p>Step 1. Standard matrix [T]<sub>{1,t,t²}</sub> = ${mat(TE)} (upper triangular: eigenvalues ${lam.map(fs).join(', ')}, distinct ⇒ diagonalizable).</p><p>Step 2. Eigenvectors: T((t − c)ʲ) = ${fs(al)}(t − c)ʲ + j(t − c)ʲ, so B = {${[0,1,2].map(bS).join(', ')}} with [T]<sub>B</sub> = diag(${lam.map(fs).join(', ')}).</p><p>Step 3. q = ${d.map((x,j)=>fsp(x)+(j?'·'+bS(j):'')).join(' + ')} (Taylor at t = ${fs(c)}: q(c), q′(c), q″(c)/2).</p><p>Step 4. T${sup(k)}(q) = ${dk.map((x,j)=>fsp(x)+(j?'·'+bS(j):'')).join(' + ')} = ${poly(out)}.</p>`,
    _d:{al, c, k, q} };
}),
mkH('54-8-hard-matrix-BC','54-8',0,r=>{
  const PB=randUnimod(r,3,3), Cm=randUnimod(r,2,3); const a=r.int(-2,2), b=r.int(-2,2);
  const Tv=j=>{ const p=colOf(PB,j); return [p[0]+p[1]*a+p[2]*a*a, p[1]+2*p[2]*b]; };
  const TB=[0,1].map(i=>[0,1,2].map(j=>Tv(j)[i])); const Ci=inv(Cm); const M=fmul(Ci,TB); need(maxAbs(M)<=15);
  return { prompt:`<p>T : ℙ₂ → ℝ² is T(p) = (p(${fs(a)}), p′(${fs(b)})). Let B = {${[0,1,2].map(j=>poly(colOf(PB,j))).join(', ')}} (basis of ℙ₂) and C = {${col(colOf(Cm,0))}, ${col(colOf(Cm,1))}} (basis of ℝ²). Find the matrix M of T relative to B and C. Enter its entries row by row (6 numbers).</p>`,
    kind:'list', answer: ansL(M.flat()), hint:'Column j of M is [T(bⱼ)]_C: evaluate T on each bⱼ, then solve for C-coordinates.',
    solution:`<p>Step 1. ${[0,1,2].map(j=>`T(b${sub(j+1)}) = ${tup(Tv(j))}`).join(', ')}.</p><p>Step 2. [v]<sub>C</sub> solves [c₁ c₂]y = v; [c₁ c₂]⁻¹ = ${mat(Ci)}.</p><p>Step 3. M = [c₁ c₂]⁻¹[T(b₁) T(b₂) T(b₃)] = ${mat(Ci)}${mat(TB)} = ${mat(M)}.</p>`,
    _d:{PB, Cm, a, b} };
}),
mkH('54-8-hard-complex-power','54-8',3,r=>{
  const [al,be]=r.pick([[1,1],[1,-1],[0,1],[0,-1],[0,2],[0,-2],[1,2],[2,1],[-1,1],[1,-2]]); const r2=al*al+be*be;
  const k=r.int(3,6); need(Math.pow(r2,k/2)<=130);
  const P=randUnimod(r,2,3); const Pi=inv(P); const C=[[al,-be],[be,al]]; const A=fmul(fmul(P,C),Pi);
  let Ck=eyeI(2); for(let t=0;t<k;t++) Ck=imul(Ck,C); const x=rvec(r,2,-3,3); need(x.some(v=>v));
  const res=fmv(fmul(fmul(P,Ck),Pi),x);
  const v=[P[0][0]+'',P[1][0]+'']; const vS=[0,1].map(i=>cxS(P[i][0],P[i][1]));
  return { prompt:`<p>A = ${mat(A)}, x = ${col(x)}. Write A = PCP⁻¹ with C = [a −b; b a] (rotation–scaling) and use it to compute A${sup(k)}x.</p>`, kind:'list', answer: ansL(res),
    hint:'Eigenvalue λ = a − bi with eigenvector v: P = [Re v Im v], C = [a −b; b a]; then A^k = PC^kP⁻¹ and C^k = r^k·(rotation by kφ).',
    solution:`<p>Step 1. det(A − λI) = λ² − ${fsp(2*al)}λ + ${r2} ⇒ λ = ${cxS(al,-be)}, ${cxS(al,be)}.</p><p>Step 2. An eigenvector for λ = ${cxS(al,-be)} is v = (${vS.join(', ')}), so P = [Re v Im v] = ${mat(P)} and C = ${mat(C)} (r = √${r2}).</p><p>Step 3. C${sup(k)} = ${mat(Ck)} (r${sup(k)} times a rotation by ${k}φ), P⁻¹ = ${mat(Pi)}.</p><p>Step 4. A${sup(k)}x = PC${sup(k)}P⁻¹x = ${tup(res)}.</p>`,
    _d:{A, k, x} };
}),
mkH('54-8-hard-unit-modulus','54-8',4,r=>{
  const a=rnz(r,-3,3), b=rnz(r,-4,4), c=rnz(r,-4,4); const h=fr(1+b*c,a); const tr=h.add(a); need(tr.mul(tr).toNum()<4 - 1e-9);
  const A0=[[fs(a),fs(b)],[fs(c),'h']];
  return { prompt:`<p>A = ${matS(A0)} has complex eigenvalues for the value of h asked for here. For which h do the iterates x<sub>k+1</sub> = Ax<sub>k</sub> (x₀ ≠ 0) neither spiral in to 0 nor spiral out, staying on a closed ellipse?</p>`,
    kind:'num', answer: ans(h), hint:'For complex eigenvalues λ, λ̄ of a real 2×2: |λ|² = λλ̄ = det A. Neither in nor out ⇔ |λ| = 1.',
    solution:`<p>Step 1. Complex pair λ, λ̄ ⇒ |λ|² = λλ̄ = det A = ${fs(a)}h − ${fsp(b*c)}.</p><p>Step 2. A is similar to r·(rotation) with r = |λ|; orbits stay on an ellipse ⇔ r = 1 ⇔ det A = 1 ⇒ ${fs(a)}h = ${fs(1+b*c)} ⇒ h = ${fs(h)}.</p><p>Step 3. Check the eigenvalues really are complex: tr A = ${fs(tr)}, (tr A)² − 4 det A = ${fs(tr.mul(tr).sub(4))} < 0. ✓ (det A &lt; 1 spirals in, &gt; 1 spirals out.)</p>`,
    _d:{a, b, c} };
}),
);
// ---------------- 54-9
G['54-9'].push(
mkH('54-9-hard-closest-nonorth','54-9',4,r=>{
  const w1=rvec(r,4,-3,3), w2=rvec(r,4,-3,3); need(rank([w1,w2])===2 && doti(w1,w2)!==0);
  const N=nullBasis([w1,w2]).vecs.map(intScale); const s=r.int(-1,1), t=r.int(-1,1); need(s||t);
  const z=N[0].map((x,i)=>s*x+t*N[1][i]); const al=rnz(r,-2,2), be=r.int(-2,2); const yh=w1.map((x,i)=>al*x+be*w2[i]); const y=yh.map((x,i)=>x+z[i]); need(maxAbs([y])<=14);
  const G2=[[doti(w1,w1),doti(w1,w2)],[doti(w1,w2),doti(w2,w2)]], rhs=[doti(w1,y),doti(w2,y)];
  const wrong=w1.map((x,i)=>fr(rhs[0]*x,G2[0][0]).add(fr(rhs[1]*w2[i],G2[1][1])));
  return { prompt:`<p>W = Span{w₁, w₂} with w₁ = ${col(w1)}, w₂ = ${col(w2)}, and y = ${col(y)}. Find the point ŷ of W closest to y, and the squared distance ‖y − ŷ‖². Enter ŷ (4 entries), then the squared distance.</p>`,
    kind:'list', answer: ansL(yh).concat([doti(z,z)]), hint:'w₁·w₂ ≠ 0 — the basis is NOT orthogonal, so the sum of one-vector projections is wrong. First replace w₂ by its component orthogonal to w₁, or solve for c₁, c₂ from (y − c₁w₁ − c₂w₂) ⟂ w₁, w₂.',
    solution:`<p>Step 1. w₁·w₂ = ${fs(doti(w1,w2))} ≠ 0, so the formula Σ (y·wᵢ/wᵢ·wᵢ)wᵢ does not apply (it would give ${tup(wrong)}).</p><p>Step 2. ŷ = c₁w₁ + c₂w₂ with y − ŷ ⟂ w₁, w₂: ${mat(G2)}${col(['c₁','c₂'])} = ${col(rhs)} ⇒ c₁ = ${fs(al)}, c₂ = ${fs(be)}.</p><p>Step 3. ŷ = ${tup(yh)}, y − ŷ = ${tup(z)} (check: ⟂ w₁ and w₂), ‖y − ŷ‖² = ${doti(z,z)}.</p>`,
    _d:{w1, w2, y} };
}),
mkH('54-9-hard-dist-nul','54-9',4,r=>{
  const m=r.pick([1,2]); const A=Array.from({length:m},()=>rvec(r,4,-3,3)); need(rank(A)===m && A.every(row=>row.filter(x=>x).length>=2));
  const y=rvec(r,4,-4,4); const AAt=imul(A,T_(A)); const Ay=imv(A,y); const c=m===1?[fr(Ay[0],AAt[0][0])]:fmv(inv(AAt),Ay);
  const z=[0,1,2,3].map(i=>A.reduce((s,row,k)=>s.add(c[k].mul(row[i])),F0)); const yh=y.map((x,i)=>F.of(x).sub(z[i])); const d2=dotF(z,z); need(!d2.isZero());
  return { prompt:`<p>W = Nul A for A = ${mat(A)}, and y = ${col(y)}. Find the point ŷ ∈ W closest to y and the distance from y to W. Enter ŷ (4 entries), then the distance, all to three decimal places.</p>`,
    kind:'list', answer: ansL(yh).concat([Math.sqrt(d2.toNum())]), hint:'W⊥ = (Nul A)⊥ = Row A. Project y onto Row A (the rows need not be orthogonal), then ŷ = y − proj_{Row A} y.',
    solution:`<p>Step 1. W⊥ = Row A = Span of the row${m>1?'s':''} of A. y = ŷ + z with z = proj<sub>Row A</sub>y ∈ W⊥ and ŷ ∈ W.</p><p>Step 2. z = Aᵀc with (AAᵀ)c = Ay: AAᵀ = ${mat(AAt)}, Ay = ${tup(Ay)} ⇒ c = ${tup(c)}; z = ${tup(z)}.</p><p>Step 3. ŷ = y − z = ${tup(yh)} (check: Aŷ = 0). Distance = ‖z‖ = √(${fs(d2)}) ≈ ${e3(Math.sqrt(d2.toNum()))}.</p>`,
    _d:{A, y} };
}),
mkH('54-9-hard-orth-coords-h','54-9',2,r=>{
  const u1=rvec(r,4,-2,2); need(u1.filter(x=>x).length>=2);
  const comb=vs=>{ const co=vs.map(()=>r.int(-1,1)); return vs[0].map((_,i)=>vs.reduce((s,w,k)=>s.add(F.of(w[i]).mul(co[k])),F0)); };
  const u2=intScale(comb(nullBasis([u1]).vecs)); need(u2.some(x=>x)); const u3=intScale(comb(nullBasis([u1,u2]).vecs)); need(u3.some(x=>x));
  need(maxAbs([u1,u2,u3])<=5); const nn=intScale(nullBasis([u1,u2,u3]).vecs[0]);
  const c=rvec(r,3,-2,2); need(c.filter(x=>x).length>=2); const U=[u1,u2,u3]; const y=[0,1,2,3].map(i=>U.reduce((s,u,k)=>s+c[k]*u[i],0));
  const cand=[0,1,2,3].filter(i=>nn[i]!==0); const p=r.pick(cand); const h0=y[p]; need(Math.abs(h0)<=15);
  return { prompt:`<p>u₁ = ${col(u1)}, u₂ = ${col(u2)}, u₃ = ${col(u3)}, y = ${matS(y.map((x,i)=>[i===p?'h':fs(x)]))}. W = Span{u₁, u₂, u₃}.</p><p>(1) Find h such that y ∈ W. (2) For that h, find the coordinates c₁, c₂, c₃ of y in the basis {u₁, u₂, u₃}. Enter h, c₁, c₂, c₃.</p>`,
    kind:'list', answer:[h0].concat(c), hint:'The uᵢ are mutually orthogonal. W⊥ is a line: y ∈ W ⇔ y ⟂ W⊥. Then cᵢ = (y·uᵢ)/(uᵢ·uᵢ).',
    solution:`<p>Step 1. u₁·u₂ = ${doti(u1,u2)}, u₁·u₃ = ${doti(u1,u3)}, u₂·u₃ = ${doti(u2,u3)}: an orthogonal set, so a basis of the 3-dimensional W.</p><p>Step 2. W⊥ = Nul[u₁ᵀ; u₂ᵀ; u₃ᵀ] = Span{n}, n = ${tup(nn)}. y ∈ W ⇔ n·y = 0: ${lin([nn.reduce((s2,x,i)=>i===p?s2:s2+x*y[i],0), nn[p]],['','h'])} = 0 ⇒ h = ${fs(h0)}.</p><p>Step 3. ${[0,1,2].map(k=>`c${sub(k+1)} = y·u${sub(k+1)}/u${sub(k+1)}·u${sub(k+1)} = ${fs(doti(y,U[k]))}/${doti(U[k],U[k])} = ${fs(c[k])}`).join('; ')}.</p>`,
    _d:{U, y, p} };
}),
);
// ---------------- 54-10
G['54-10'].push(
mkH('54-10-hard-gs-poly','54-10',0,r=>{
  const disc=r.bool(); let mu, ipS, pts, a, b;
  if(disc){ pts=r.sample([-3,-2,-1,0,1,2,3],r.pick([4,5])).sort((x,y)=>x-y); mu=k=>fr(pts.reduce((s,t)=>s+Math.pow(t,k),0)); ipS=`⟨p, q⟩ = ${pts.map(t=>`p(${fs(t)})q(${fs(t)})`).join(' + ')}`; }
  else { a=r.int(-2,2); b=a+r.int(1,3); mu=k=>fr(Math.pow(b,k+1)-Math.pow(a,k+1),k+1); ipS=`⟨p, q⟩ = ∫ from ${fs(a)} to ${fs(b)} of p(t)q(t) dt`; }
  const m1=mu(1).div(mu(0)); const t2p1=mu(3).sub(m1.mul(mu(2))), p1p1=mu(2).sub(m1.mul(mu(1))); const kk=t2p1.div(p1p1);
  const be=kk.neg(), ga=mu(2).div(mu(0)).neg().add(kk.mul(m1));
  return { prompt:`<p>On ℙ₂ use the inner product ${ipS}. Apply Gram–Schmidt to {1, t, t²} (in this order, without normalizing) to get p₀ = 1, p₁, p₂ with p₂ = t² + βt + γ. Enter β, γ.</p>`,
    kind:'list', answer:[ans(be),ans(ga)], hint:'p₁ = t − (⟨t,1⟩/⟨1,1⟩)·1; p₂ = t² − (⟨t²,1⟩/⟨1,1⟩)·1 − (⟨t²,p₁⟩/⟨p₁,p₁⟩)p₁.',
    solution:`<p>Step 1. Moments ⟨tᵏ, 1⟩: k = 0…3: ${[0,1,2,3].map(k=>fs(mu(k))).join(', ')}.</p><p>Step 2. p₁ = t − ${fsp(mu(1))}/${fsp(mu(0))} = t ${m1.sign()<0?'+':'−'} ${fs(m1.abs())}.</p><p>Step 3. ⟨t², 1⟩/⟨1, 1⟩ = ${fs(mu(2).div(mu(0)))}; ⟨t², p₁⟩ = ${fs(t2p1)}, ⟨p₁, p₁⟩ = ${fs(p1p1)}, ratio ${fs(kk)}.</p><p>Step 4. p₂ = t² − ${fsp(mu(2).div(mu(0)))} − ${fsp(kk)}(t ${m1.sign()<0?'+':'−'} ${fs(m1.abs())}) = ${poly([ga,be,F1])}: β = ${fs(be)}, γ = ${fs(ga)}.</p>`,
    _d:{disc, pts, a, b} };
}),
mkH('54-10-hard-qr','54-10',1,r=>{
  const four=r.bool(); const H4=[[1,1,1,1],[1,-1,1,-1],[1,1,-1,-1],[1,-1,-1,1]]; const base=four?signedPerm(r,H4):signedPerm(r,Q3); const sc=four?2:3;
  const cs=r.sample([0,1,2].concat(four?[3]:[]),2); const Ui=base.map(row=>cs.map(j=>row[j])); // integer columns, norm sc
  const a1=r.int(1,3), c1=r.int(1,3), b1=r.int(-3,3); const A=imul(Ui,[[a1,b1],[0,c1]]);
  const R=[[sc*a1,sc*b1],[0,sc*c1]]; const m=A.length; const bb=rvec(r,m,-4,4); const Qtb=[0,1].map(j=>fr(doti(colOf(Ui,j),bb),sc));
  const x2=Qtb[1].div(R[1][1]), x1=Qtb[0].sub(x2.mul(R[0][1])).div(R[0][0]);
  return { prompt:`<p>A = ${mat(A)}, b = ${col(bb)}. Find the QR factorization of A (Q with orthonormal columns, R upper triangular with positive diagonal) and use it to find the least-squares solution x̂ (Rx̂ = Qᵀb). Enter r₁₁, r₁₂, r₂₂, x̂₁, x̂₂.</p>`,
    kind:'list', answer:[R[0][0],R[0][1],R[1][1],ans(x1),ans(x2)], hint:'Gram–Schmidt on the columns: r₁₁ = ‖a₁‖, q₁ = a₁/r₁₁, r₁₂ = q₁·a₂, v₂ = a₂ − r₁₂q₁, r₂₂ = ‖v₂‖. Then back-substitute Rx̂ = Qᵀb.',
    solution:`<p>Step 1. r₁₁ = ‖a₁‖ = ${R[0][0]}, q₁ = (1/${sc})${tup(colOf(Ui,0))}.</p><p>Step 2. r₁₂ = q₁·a₂ = ${fs(R[0][1])}; v₂ = a₂ − ${fsp(R[0][1])}q₁ = ${tup(colOf(Ui,1).map(x=>x*c1))}, r₂₂ = ‖v₂‖ = ${R[1][1]}, q₂ = (1/${sc})${tup(colOf(Ui,1))}.</p><p>Step 3. Qᵀb = ${tup(Qtb)}. Solve ${mat(R)}x̂ = ${col(Qtb)}: x̂₂ = ${fs(Qtb[1])}/${R[1][1]} = ${fs(x2)}, x̂₁ = (${fs(Qtb[0])} − ${fsp(R[0][1])}·${fsp(x2)})/${R[0][0]} = ${fs(x1)}.</p>`,
    _d:{A, b:bb} };
}),
mkH('54-10-hard-ls-error','54-10',2,r=>{
  const m=r.pick([4,5]), n=r.pick([2,2,3]); const A=Array.from({length:m},()=>rvec(r,n,-3,3)); need(rank(A)===n);
  const bb=rvec(r,m,-5,5); const AtA=fmul(T_(A),A), Atb=fmv(T_(A),bb); const x=fmv(inv(AtA),Atb);
  const res=bb.map((v,i)=>F.of(v).sub(dotF(A[i],x))); const e2=dotF(res,res); need(!e2.isZero());
  return { prompt:`<p>A = ${mat(A)}, b = ${col(bb)}. Find the least-squares solution x̂ of Ax = b and the least-squares error ‖b − Ax̂‖. Enter x̂ (${n} entries), then the error, all to three decimal places.</p>`,
    kind:'list', answer: x.map(v=>v.toNum()).concat([Math.sqrt(e2.toNum())]), hint:'Normal equations AᵀAx̂ = Aᵀb; then the residual b − Ax̂ and its length.',
    solution:`<p>Step 1. AᵀA = ${mat(AtA)}, Aᵀb = ${tup(Atb)}.</p><p>Step 2. ${solveWork(AtA,Atb,x,'x̂')} ≈ (${x.map(v=>e3(v.toNum())).join(', ')}).</p><p>Step 3. Ax̂ = ${tup(A.map(row=>dotF(row,x)))}, b − Ax̂ = ${tup(res)}, ‖b − Ax̂‖² = ${fs(e2)}, error = √(${fs(e2)}) ≈ ${e3(Math.sqrt(e2.toNum()))}.</p>`,
    _d:{A, b:bb} };
}),
mkH('54-10-hard-fit-quad','54-10',3,r=>{
  const xsv=r.pick([[-2,-1,0,1,2],[-3,-1,0,1,3],[-2,-1,1,2],[-3,-2,0,2,3],[-3,-1,1,3]]); const yv=xsv.map(()=>r.int(-5,5));
  const X=xsv.map(x=>[1,x,x*x]); const XtX=fmul(T_(X),X), Xty=fmv(T_(X),yv); const be=fmv(inv(XtX),Xty);
  need(be.some(v=>!v.isInt())); // exact fit would be degenerate
  return { prompt:`<p>Fit y = β₀ + β₁x + β₂x² by least squares to the data (x, y): ${xsv.map((x,i)=>`(${fs(x)}, ${fs(yv[i])})`).join(', ')}. Enter β₀, β₁, β₂.</p>`,
    kind:'list', answer: ansL(be), hint:'Design matrix X has rows (1, xᵢ, xᵢ²); solve XᵀXβ = Xᵀy. Symmetric x-values make Σx = Σx³ = 0.',
    solution:`<p>Step 1. X = ${mat(X)}, y = ${tup(yv)}.</p><p>Step 2. XᵀX = ${mat(XtX)}, Xᵀy = ${tup(Xty)} (Σx = Σx³ = 0, so β₁ decouples: β₁ = ${fs(Xty[1])}/${fs(XtX[1][1])}).</p><p>Step 3. The remaining 2×2 system in β₀, β₂ gives β = ${tup(be)}.</p>`,
    _d:{xs:xsv, ys:yv} };
}),
mkH('54-10-hard-ip-proj','54-10',5,r=>{
  const [a,b]=r.pick([[0,1],[0,2],[-1,1],[-1,2],[0,3],[1,3]]); const f=[r.int(-3,3),r.int(-3,3),r.int(-3,3),r.int(-2,2)]; need(f[2]||f[3]);
  const mu=k=>fr(Math.pow(b,k+1)-Math.pow(a,k+1),k+1); const m1=mu(1).div(mu(0));
  const f1=f.reduce((s,x,k)=>s.add(mu(k).mul(x)),F0), fp=f.reduce((s,x,k)=>s.add(mu(k+1).sub(m1.mul(mu(k))).mul(x)),F0), pp=mu(2).sub(m1.mul(mu(1)));
  const c1=fp.div(pp), c0=f1.div(mu(0)).sub(c1.mul(m1));
  return { prompt:`<p>In C[${fs(a)}, ${fs(b)}] with ⟨f, g⟩ = ∫ from ${fs(a)} to ${fs(b)} of f(t)g(t) dt, find the best approximation of f(t) = ${poly(f)} by a polynomial of degree ≤ 1 (the projection onto Span{1, t}). Write it as c₀ + c₁t and enter c₀, c₁.</p>`,
    kind:'list', answer:[ans(c0),ans(c1)], hint:'{1, t} is orthogonal only when the interval is symmetric about 0. In general use the orthogonal pair {1, t − m} with m = ⟨t,1⟩/⟨1,1⟩, then add the two projections.',
    solution:`<p>Step 1. Orthogonal basis: 1 and p₁ = t − ${fsp(m1)} (⟨t,1⟩/⟨1,1⟩ = ${fs(mu(1))}/${fs(mu(0))}).</p><p>Step 2. ⟨f, 1⟩ = ${fs(f1)}, ⟨1, 1⟩ = ${fs(mu(0))}; ⟨f, p₁⟩ = ${fs(fp)}, ⟨p₁, p₁⟩ = ${fs(pp)}.</p><p>Step 3. proj = ${fs(f1.div(mu(0)))} + (${fs(c1)})(t − ${fsp(m1)}) = ${fs(c0)} ${c1.sign()<0?'−':'+'} ${fs(c1.abs())}t.</p>`,
    _d:{a, b, f} };
}),
);
// ---------------- 54-11
G['54-11'].push(
mkH('54-11-hard-svd-proj','54-11',3,r=>{
  const r1=r.int(0,3)===0; let A; if(r1){ const a=rvec(r,3,-3,3), v=rvec(r,2,-2,2); need(a.filter(x=>x).length>=2 && v.filter(x=>x).length===2 && gcd(v[0],v[1])===1); A=a.map(x=>v.map(y=>x*y)); need(maxAbs(A)<=9); }
  else { A=Array.from({length:3},()=>rvec(r,2,-3,3)); need(rank(A)===2); }
  const bb=rvec(r,3,-4,4); const G2=imul(T_(A),A); const ev=eigSym2(G2[0][0],G2[0][1],G2[1][1]); const s1=Math.sqrt(ev.l1), s2=Math.sqrt(Math.max(0,ev.l2));
  let p; if(r1){ const a=colOf(A,0).some(x=>x)?colOf(A,0):colOf(A,1); p=a.map(x=>fr(doti(a,bb)*x,doti(a,a))); }
  else { p=fmv(fmul(fmul(A,inv(G2)),T_(A)),bb); }
  const u=[ev.v1,ev.v2].map((v,k)=>{ const s=k?s2:s1; return s>1e-9? A.map(row=>(row[0]*v[0]+row[1]*v[1])/s) : null; });
  return { prompt:`<p>A = ${mat(A)}, b = ${col(bb)}. Find the singular values σ₁ ≥ σ₂ of A, then use the left singular vectors to project b onto Col A. Enter σ₁, σ₂, then the projection (3 entries), all to three decimal places.</p>`,
    kind:'list', answer:[s1,s2].concat(p.map(x=>x.toNum())), hint:'σᵢ = √(eigenvalues of AᵀA). uᵢ = Avᵢ/σᵢ for σᵢ > 0 is an orthonormal basis of Col A; proj = Σ (uᵢ·b)uᵢ.',
    solution:`<p>Step 1. AᵀA = ${mat(G2)}, eigenvalues ${e3(ev.l1)} and ${e3(Math.max(0,ev.l2))} ⇒ σ₁ ≈ ${e3(s1)}, σ₂ ≈ ${e3(s2)}${r1?' (rank 1: A = a·vᵀ)':''}.</p><p>Step 2. Unit eigenvectors v₁ ≈ (${ev.v1.map(e3).join(', ')}), v₂ ≈ (${ev.v2.map(e3).join(', ')}). ${u.map((x,k)=>x?`u${sub(k+1)} = Av${sub(k+1)}/σ${sub(k+1)} ≈ (${x.map(e3).join(', ')})`:`σ${sub(k+1)} = 0 contributes nothing to Col A`).join('; ')}.</p><p>Step 3. Col A = Span{${u.filter(x=>x).map((_,k)=>'u'+sub(k+1)).join(', ')}} (orthonormal), so proj b = ${u.filter(x=>x).map((x,k)=>`(${e3(x[0]*bb[0]+x[1]*bb[1]+x[2]*bb[2])})u${sub(k+1)}`).join(' + ')} = ${tup(p)} ≈ (${p.map(x=>e3(x.toNum())).join(', ')}).</p>`,
    _d:{A, b:bb} };
}),
mkH('54-11-hard-spectral-power','54-11',1,r=>{
  const w=signPerm3(r,r.pick([[1,1,0],[1,1,1],[1,1,2]])); const ww=doti(w,w); const lam=r.int(-2,2), s=r.pick([1,-1]); const mu=lam+s*ww;
  const A=[0,1,2].map(i=>[0,1,2].map(j=>(i===j?lam:0)+s*w[i]*w[j])); const k=r.int(3,4); const i=r.int(0,2); let j=r.int(0,1); if(j>=i) j++;
  const coef=(Math.pow(mu,k)-Math.pow(lam,k))/ww; const Ak=(a,b2)=>(a===b2?Math.pow(lam,k):0)+coef*w[a]*w[b2];
  return { prompt:`<p>A = ${mat(A)} is symmetric. Use its spectral decomposition to find the (${i+1}, ${j+1}) and (${i+1}, ${i+1}) entries of A${sup(k)}.</p>`,
    kind:'list', answer:[Ak(i,j),Ak(i,i)], hint:'A − λI has rank 1 for the repeated eigenvalue: A = λI + c·wwᵀ. Then A = μuuᵀ + λ(I − uuᵀ) and A^k = μ^k uuᵀ + λ^k(I − uuᵀ).',
    solution:`<p>Step 1. A − ${fsp(lam)}I = ${mat(A.map((row,a)=>row.map((x,b2)=>x-(a===b2?lam:0))))} has rank 1 (every row is a multiple of w = ${tup(w)}), so λ = ${fs(lam)} has a 2-dimensional eigenspace (w⊥); the trace gives the third eigenvalue μ = ${fs(mu)}, eigenvector w (‖w‖² = ${ww}).</p><p>Step 2. Spectral decomposition: A = ${fs(mu)}·uuᵀ + ${fsp(lam)}(I − uuᵀ), u = w/√${ww}, so A${sup(k)} = ${fsp(Math.pow(lam,k))}I + (${fs(Math.pow(mu,k))} − ${fsp(Math.pow(lam,k))})·wwᵀ/${ww} = ${fsp(Math.pow(lam,k))}I + ${fsp(coef)}·wwᵀ.</p><p>Step 3. Entry (${i+1},${j+1}) = ${fsp(coef)}·(${fs(w[i])})(${fs(w[j])}) = ${fs(Ak(i,j))}; entry (${i+1},${i+1}) = ${fsp(Math.pow(lam,k))} + ${fsp(coef)}·(${fs(w[i])})² = ${fs(Ak(i,i))}.</p>`,
    _d:{A, k, i, j} };
}),
mkH('54-11-hard-eigspace-gs','54-11',0,r=>{
  const w=signPerm3(r,r.pick([[1,1,0],[1,1,1],[1,1,2],[1,2,2]])); const ww=doti(w,w); const lam=r.int(-2,2), s=r.pick([1,-1]);
  const A=[0,1,2].map(i=>[0,1,2].map(j=>(i===j?lam:0)+s*w[i]*w[j])); need(maxAbs(A)<=9);
  const a=intScale(cross(w,rvec(r,3,-2,2))); need(a.some(x=>x) && maxAbs([a])<=4);
  const NB=nullBasis([w]).vecs; const cv=NB.find(v=>rank([v,a])===2); need(cv);
  const ca=dotF(cv,a), aa=doti(a,a); const b0=cv.map((x,i)=>x.sub(ca.mul(a[i]).div(aa)));
  const jx=r.pick([0,1,2].filter(i=>!b0[i].isZero())); const g=rnz(r,-3,3); const bv=b0.map(x=>x.mul(g).div(b0[jx]));
  return { prompt:`<p>A = ${mat(A)}. One eigenvalue λ of A has a 2-dimensional eigenspace, which contains a = ${col(a)}. Find λ and the vector b in that eigenspace with b ⟂ a and b${sub(jx+1)} = ${fs(g)} (as Gram–Schmidt would produce for an orthogonal diagonalization). Enter λ, then b.</p>`,
    kind:'list', answer:[lam].concat(ansL(bv)), hint:'A − λI has rank 1 for the repeated eigenvalue, so its eigenspace is a plane x·w = 0. Take a second basis vector c and subtract its projection onto a.',
    solution:`<p>Step 1. A − ${fsp(lam)}I = ${mat(A.map((row,i2)=>row.map((x,j2)=>x-(i2===j2?lam:0))))} has rank 1, so λ = ${fs(lam)} (other eigenvalue ${fs(lam+s*ww)}). Eigenspace: ${lin(w,xs(3))} = 0, basis vectors e.g. ${NB.map(tup).join(', ')}; a lies in it (w·a = 0, where w = ${tup(w)} is the normal vector of the plane).</p><p>Step 2. Gram–Schmidt with c = ${tup(cv)}: b′ = c − (c·a/a·a)a = c − (${fs(ca)}/${aa})a = ${tup(b0)}.</p><p>Step 3. Scale so entry ${jx+1} is ${fs(g)}: b = ${tup(bv)}. (b ⟂ a and Ab = ${fs(lam)}b.)</p>`,
    _d:{A, a, jx, g} };
}),
mkH('54-11-hard-svd-subspaces','54-11',4,r=>{
  const Ui=signedPerm(r,Q3), Vi=signedPerm(r,Q3); const rk=r.pick([1,2]); const sv=rk===2? r.sample([2,3,4,5,6,9],2).sort((x,y)=>y-x).concat([0]) : [r.pick([2,3,5,6,9]),0,0];
  const S=r.pick(['Col A','Nul A','Row A','Nul Aᵀ']); const yv=rvec(r,3,-4,4); need(yv.filter(x=>x).length>=2);
  const useU=(S==='Col A'||S==='Nul Aᵀ'), pos=(S==='Col A'||S==='Row A'); const B=useU?Ui:Vi; const idx=[0,1,2].filter(k=>pos?sv[k]>0:sv[k]===0);
  let p=[F0,F0,F0]; idx.forEach(k=>{ const q=colOf(B,k); const c=doti(q,yv); p=p.map((x,i)=>x.add(fr(c*q[i],9))); }); need(p.some(x=>!x.isZero()));
  return { prompt:`<p>A = UΣVᵀ with U = (1/3)${mat(Ui)}, Σ = ${mat([0,1,2].map(i=>[0,1,2].map(j=>i===j?sv[i]:0)))}, V = (1/3)${mat(Vi)} (U, V orthogonal). For y = ${col(yv)}, find the orthogonal projection of y onto ${S}.</p>`,
    kind:'list', answer: ansL(p), hint:'With rank r: Col A = Span{u₁..u_r}, Nul Aᵀ = Span{u_{r+1}..}, Row A = Span{v₁..v_r}, Nul A = Span{v_{r+1}..}. Orthonormal bases ⇒ proj = Σ (y·q)q.',
    solution:`<p>Step 1. rank A = number of nonzero σ's = ${rk}.</p><p>Step 2. ${S} = Span{${idx.map(k=>(useU?'u':'v')+sub(k+1)).join(', ')}} (columns of ${useU?'U':'V'}; ${pos?'σ > 0':'σ = 0'}), an orthonormal basis.</p><p>Step 3. ${idx.map(k=>`y·${useU?'u':'v'}${sub(k+1)} = ${fs(fr(doti(colOf(B,k),yv),3))}`).join('; ')}. proj = Σ (y·q)q = ${tup(p)}.</p>`,
    _d:{Ui, Vi, sv, S, y:yv} };
}),
);
// ---------------- 54-12
G['54-12'].push(
mkH('54-12-hard-uc-superpos','54-12',5,r=>{
  const s=r.int(0,2); let r1, r2, rr;
  if(s===2){ r1=r2=rr=rnz(r,-3,3); } else if(s===1){ r1=rnz(r,-3,3); r2=rnz(r,-3,3); need(r2!==r1); rr=r1; } else { r1=rnz(r,-3,3); r2=rnz(r,-3,3); rr=rnz(r,-3,3); need(rr!==r1 && rr!==r2); }
  const b=-(r1+r2), c=r1*r2; const Af=rnz(r,-6,6), B=r.int(-6,6), C0=r.int(-6,6); need(B||C0);
  const pr=rr*rr+b*rr+c; const K = s===0? fr(Af,pr) : s===1? fr(Af,2*rr+b) : fr(Af,2);
  const al=fr(B,c), bt=fr(C0,1).sub(al.mul(b)).div(c);
  const ode=`${lin([1,b,c],['y″','y′','y'])} = ${lin([Af,B,C0],[eT(rr),'t',''])}`;
  const why = s===0? `r = ${fs(rr)} is not a root ⇒ s = 0; plugging Ke${sup(rr)}ᵗ: K·p(${fs(rr)}) = K·${fsp(pr)} = ${fs(Af)} ⇒ K = ${fs(K)}.`
    : s===1? `r = ${fs(rr)} is a simple root ⇒ s = 1; plugging Kt·e<sup>${dn(String(rr))}t</sup> leaves K·p′(${fs(rr)}) = K(2·${fsp(rr)} + ${fsp(b)}) = K·${fsp(2*rr+b)} = ${fs(Af)} ⇒ K = ${fs(K)}.`
    : `r = ${fs(rr)} is a DOUBLE root ⇒ s = 2; plugging Kt²e<sup>${dn(String(rr))}t</sup> leaves 2K = ${fs(Af)} ⇒ K = ${fs(K)}.`;
  return { prompt:`<p>${ode}.</p><p>By superposition y<sub>p</sub> = Ktˢ${eT(rr)} + (αt + β), with s ∈ {0, 1, 2} the smallest power that works. Enter s, K, α, β.</p>`,
    kind:'list', answer:[s, ans(K), ans(al), ans(bt)], hint:'Roots of r² + br + c decide s (multiplicity of the exponent as a root). Solve each forcing term separately, then add.',
    solution:`<p>Step 1. Characteristic polynomial p(r) = ${lin([1,b,c],['r²','r',''])} = (r ${r1<0?'+':'−'} ${Math.abs(r1)})(r ${r2<0?'+':'−'} ${Math.abs(r2)}).</p><p>Step 2. Term ${fs(Af)}${eT(rr)}: ${why}</p><p>Step 3. Term ${lin([B,C0],['t',''])}: 0 is not a root (c = ${fs(c)} ≠ 0), try αt + β: ${fs(c)}α t + (${fs(b)}α + ${fs(c)}β) = ${lin([B,C0],['t',''])} ⇒ α = ${fs(al)}, β = ${fs(bt)}.</p><p>Step 4. y<sub>p</sub> = ${fsp(K)}${s===0?'':s===1?'t':'t²'}${eT(rr)} + (${fs(al)})t + (${fs(bt)}): s = ${s}.</p>`,
    _d:{b, c, Af, B, C0, rr} };
}),
mkH('54-12-hard-ic-forced','54-12',1,r=>{
  const r1=r.int(-3,-1), r2=r.int(1,3); const b=-(r1+r2), c=r1*r2; const K=rnz(r,-6,6); const yss=fr(K,c); const y0=r.int(-3,3);
  const a0=yss.neg().add(y0).mul(r1);
  return { prompt:`<p>${lin([1,b,c],['y″','y′','y'])} = ${fs(K)}, y(0) = ${fs(y0)}, y′(0) = α. Find the value of α for which the solution stays bounded as t → ∞.</p>`,
    kind:'num', answer: ans(a0), hint:'y = y_p + c₁e^{r₁t} + c₂e^{r₂t} with one positive root: bounded ⇔ the coefficient of the growing exponential is 0.',
    solution:`<p>Step 1. Roots: ${fs(r1)}, ${fs(r2)}. Constant forcing: y<sub>p</sub> = ${fs(K)}/${fsp(c)} = ${fs(yss)}.</p><p>Step 2. y = ${fs(yss)} + c₁e<sup>${dn(String(r1))}t</sup> + c₂e<sup>${r2}t</sup>; bounded ⇔ c₂ = 0.</p><p>Step 3. With c₂ = 0: y(0) = ${fs(yss)} + c₁ = ${fs(y0)} ⇒ c₁ = ${fs(a0.div(r1))}; y′(0) = ${fs(r1)}c₁ = α ⇒ α = ${fs(a0)}.</p>`,
    _d:{b, c, K, y0} };
}),
mkH('54-12-hard-reduction','54-12',6,r=>{
  const m=r.pick([1,2,-1]), a=r.pick([1,-1,2,-2,fr(1,2),fr(-1,2)]), t1=r.pick([1,2]); const aF=F.of(a), D=aF.d;
  const c2=[0,0,D], c1=pscale([0,-2*m,aF.neg()],D).concat([F0]).slice(0,3), c0=pscale([m*(m+1),aF.mul(m)],D);
  const y1S=m===1?'t':m===2?'t²':'t⁻¹'; const y2v=Math.pow(t1,m)*(Math.exp(aF.toNum()*t1)-1)/aF.toNum();
  const term=(pc,nm,first)=>{ const s=poly(pnorm(pc)); if(s==='0') return ''; return (first?'':' + ')+`(${s})${nm}`; };
  return { prompt:`<p>y₁ = ${y1S} solves ${term(c2,'y″',true)}${term(c1,'y′')}${term(c0,'y')} = 0 for t > 0. Use reduction of order, y₂ = v·y₁, taking v′ = e<sup>−∫p dt</sup>/y₁² exactly (p = coefficient of y′ after dividing by the y″ coefficient; antiderivative with constant 0; no extra constant factor) and v(0) = 0. Find y₂(${t1}) to three decimal places.</p>`,
    kind:'num', answer: y2v, hint:'Standard form y″ + p y′ + q y = 0; then v′ = e^{−∫p}/y₁².',
    solution:`<p>Step 1. Standard form: divide by ${D===1?'':fs(D)}t²: p(t) = −${m===1?'2':m===2?'4':'(−2)'}/t − ${fsp(aF)}, so −∫p dt = ${fs(2*m)} ln t + ${fsp(aF)}t and e<sup>−∫p</sup> = t${sup(2*m)}e<sup>${fs(aF)}t</sup>.</p><p>Step 2. v′ = e<sup>−∫p</sup>/y₁² = t${sup(2*m)}e<sup>${fs(aF)}t</sup>/t${sup(2*m)} = e<sup>${fs(aF)}t</sup>.</p><p>Step 3. v = (e<sup>${fs(aF)}t</sup> − 1)/${fsp(aF)} (so v(0) = 0), y₂ = ${y1S}·(e<sup>${fs(aF)}t</sup> − 1)/${fsp(aF)}.</p><p>Step 4. y₂(${t1}) = ${Math.pow(t1,m)===1?'':fs(m<0?fr(1,Math.pow(t1,-m)):Math.pow(t1,m))+'·'}(e<sup>${fs(aF.mul(t1))}</sup> − 1)/${fsp(aF)} ≈ ${e3(y2v)}.</p>`,
    _d:{m, a:aF.toNum(), t1} };
}),
mkH('54-12-hard-critical','54-12',5,r=>{
  const mm=r.int(1,3), rr=r.int(1,3); const k=mm*rr*rr, b=2*mm*rr; const mode=r.pick(['zero','peak']); const y0=rnz(r,-4,4), v0=r.int(-6,6);
  const A1=v0+rr*y0; need(A1!==0); const ts = mode==='zero'? fr(-y0,A1) : fr(v0,rr*A1); need(ts.sign()>0);
  return { prompt:`<p>${mm===1?'':fs(mm)}y″ + by′ + ${k===1?'':fs(k)}y = 0. (1) Find b > 0 that makes the motion critically damped. (2) For that b with y(0) = ${fs(y0)}, y′(0) = ${fs(v0)}, find the time t > 0 at which ${mode==='zero'?'y(t) = 0':'y′(t) = 0 (the extreme displacement)'}. Enter b, then t.</p>`,
    kind:'list', answer:[b, ans(ts)], hint:'Critical damping ⇔ b² = 4mk (double root r = −b/2m). Then y = (c₁ + c₂t)e^{rt}.',
    solution:`<p>Step 1. b² − 4·${mm}·${k} = 0 ⇒ b = ${b}; double root r = −${rr}.</p><p>Step 2. y = (c₁ + c₂t)e<sup>−${rr===1?'':rr}t</sup>: c₁ = y(0) = ${fs(y0)}, y′(0) = c₂ − ${rr}c₁ = ${fs(v0)} ⇒ c₂ = ${fs(A1)}.</p><p>Step 3. ${mode==='zero'?`y = 0 ⇔ ${fs(y0)} + ${fsp(A1)}t = 0 ⇒ t = ${fs(ts)}`:`y′ = e<sup>−${rr===1?'':rr}t</sup>[c₂ − ${rr}(c₁ + c₂t)] = 0 ⇔ ${fs(A1)} − ${rr}(${fs(y0)} + ${fsp(A1)}t) = 0 ⇒ t = ${fs(ts)}`}.</p>`,
    _d:{mm, k, y0, v0, mode} };
}),
);
// ---------------- 54-13
G['54-13'].push(
mkH('54-13-hard-complex-ivp','54-13',4,r=>{
  const al=r.int(-2,1), be=r.int(1,3); const P=randUnimod(r,2,3); const Pi=inv(P); const A=fmul(fmul(P,[[al,-be],[be,al]]),Pi); need(!A[0][1].isZero());
  const x0=rvec(r,2,-4,4); need(x0.some(x=>x)); const j=r.int(0,1);
  const Ax=fmv(A,x0); const Pc=F.of(x0[j]), Qc=Ax[j].sub(Pc.mul(al)).div(be);
  const va=[A[0][1], A[0][0].neg().add(al)], vb=[F0, F.of(be)]; // v = va + i·vb eigenvector for al + i be
  const M=[[va[0],vb[0]],[va[1],vb[1]]]; const cc=fmv(inv(M),x0);
  const xn=['x₁','x₂'][j]; need(Pc.eq(cc[0].mul(va[j]).add(cc[1].mul(vb[j]))) && Qc.eq(cc[1].mul(va[j]).sub(cc[0].mul(vb[j]))));
  return { prompt:`<p>x′ = Ax with A = ${mat(A)} and x(0) = ${col(x0)}. Writing ${xn}(t) = e<sup>αt</sup>(P cos βt + Q sin βt) with β > 0, enter α, β, P, Q.</p>`,
    kind:'list', answer:[al, be, ans(Pc), ans(Qc)], hint:'λ = α + iβ with eigenvector v = a + ib gives real solutions e^{αt}(a cos βt − b sin βt), e^{αt}(a sin βt + b cos βt); fit x(0).',
    solution:`<p>Step 1. det(A − λI) = λ² − ${fsp(2*al)}λ + ${al*al+be*be} ⇒ λ = ${cxS(al,be)}: α = ${fs(al)}, β = ${be}.</p><p>Step 2. (A − λI)v = 0 from row 1: v = (${fs(A[0][1])}, λ − ${fsp(A[0][0])}) = a + ib with a = ${tup(va)}, b = ${tup(vb)}.</p><p>Step 3. x = c₁e<sup>αt</sup>(a cos βt − b sin βt) + c₂e<sup>αt</sup>(a sin βt + b cos βt); x(0) = c₁a + c₂b = x₀ ⇒ c₁ = ${fs(cc[0])}, c₂ = ${fs(cc[1])}.</p><p>Step 4. Component ${j+1}: P = c₁a${sub(j+1)} + c₂b${sub(j+1)} = ${fs(Pc)}, Q = c₂a${sub(j+1)} − c₁b${sub(j+1)} = ${fs(Qc)}.</p>`,
    _d:{A, x0, j} };
}),
mkH('54-13-hard-repeated-full','54-13',3,r=>{
  const S=randUnimod(r,3,3); const Si=inv(S); const lam=r.int(-3,2); let mu=r.int(-3,3); need(mu!==lam);
  const A=fmul(fmul(S,[[lam,0,0],[0,lam,0],[0,0,mu]]),Si); need(maxAbs(A)<=9 && A.flat().filter(x=>x.isZero()).length<=4);
  const x0=rvec(r,3,-4,4); const c=fmv(Si,x0); need(!c[2].isZero() && (!c[0].isZero()||!c[1].isZero()));
  const w=colOf(S,2).map(x=>c[2].mul(x)); const u=x0.map((x,i)=>F.of(x).sub(w[i]));
  const El=nullBasis(A.map((row,i)=>row.map((x,j)=>x.sub(i===j?lam:0)))).vecs, Em=nullBasis(A.map((row,i)=>row.map((x,j)=>x.sub(i===j?mu:0)))).vecs;
  const Mb=[0,1,2].map(i=>[El[0][i],El[1][i],Em[0][i]]); const co=fmv(inv(Mb),x0);
  return { prompt:`<p>x′ = Ax with A = ${mat(A)} and x(0) = ${col(x0)}. A has a repeated eigenvalue λ with a full (2-dimensional) eigenspace and a simple eigenvalue μ. The solution is x(t) = e<sup>λt</sup>u + e<sup>μt</sup>w. Enter u (3 entries), then w (3 entries).</p>`,
    kind:'list', answer: ansL(u).concat(ansL(w)), hint:'Find both eigenspaces; split x(0) into its λ-eigenspace part u and μ-eigenspace part w (solve with the 3 eigenvectors as columns).',
    solution:`<p>Step 1. det(A − λI) = ${pS(pmul(pmul([lam,-1],[lam,-1]),[mu,-1]),'λ')} ⇒ λ = ${fs(lam)} (double), μ = ${fs(mu)}.</p><p>Step 2. Nul(A − ${fsp(lam)}I) = Span{${El.map(tup).join(', ')}} (2-dimensional: full), Nul(A − ${fsp(mu)}I) = Span{${tup(Em[0])}}.</p><p>Step 3. Solve x(0) = a₁v₁ + a₂v₂ + a₃v₃: a = ${tup(co)}.</p><p>Step 4. u = a₁v₁ + a₂v₂ = ${tup(u)}, w = a₃v₃ = ${tup(w)}; x(t) = e<sup>${dn(String(lam))}t</sup>u + e<sup>${dn(String(mu))}t</sup>w.</p>`,
    _d:{A, x0, lam, mu} };
}),
mkH('54-13-hard-decay-ic','54-13',5,r=>{
  const S=randUnimod(r,3,3); const Si=inv(S).map(row=>row.map(x=>x.n)); const l1=r.int(-3,-1), l2=r.int(-3,-1), l3=r.int(1,3);
  const A=imul(imul(S,[[l1,0,0],[0,l2,0],[0,0,l3]]),Si); need(maxAbs(A)<=9); const wv=Si[2]; const p=r.int(0,2); need(wv[p]!==0);
  const x0=rvec(r,3,-4,4); const h0=fr(-wv.reduce((s,x,i)=>i===p?s:s+x*x0[i],0),wv[p]);
  const Eneg = l1===l2 ? nullBasis(A.map((row,i)=>row.map((x,j)=>x-(i===j?l1:0)))).vecs : [l1,l2].map(l=>nullBasis(A.map((row,i)=>row.map((x,j)=>x-(i===j?l:0)))).vecs[0]);
  need(Eneg.length===2); const VP=[Eneg[0].map(x=>[x]),Eneg[1].map(x=>[x]),x0.map((x,i)=>i===p?[0,1]:[x])]; const E=expandH(VP,2); need(E.p.length===2 && E.p[0].neg().div(E.p[1]).eq(h0));
  const x0S=x0.map((x,i)=>i===p?'h':fs(x));
  return { prompt:`<p>x′ = Ax with A = ${mat(A)}, x(0) = ${matS(x0S.map(x=>[x]))}. Find the value of h for which x(t) → 0 as t → ∞.</p>`,
    kind:'num', answer: ans(h0), hint:'Eigenvalues: two negative, one positive. x(t) → 0 ⇔ x(0) has no component along the unstable eigenvector ⇔ x(0) ∈ span of the stable eigenvectors.',
    solution:`<p>Step 1. Eigenvalues ${[l1,l2,l3].map(fs).join(', ')} (characteristic polynomial ${pS(pmul(pmul([l1,-1],[l2,-1]),[l3,-1]),'λ')}); ${fs(l3)} > 0 is unstable.</p><p>Step 2. Stable eigenvectors: ${Eneg.map(tup).join(', ')}. x(t) = c₁e<sup>${dn(String(l1))}t</sup>v₁ + c₂e<sup>${dn(String(l2))}t</sup>v₂ + c₃e<sup>${l3}t</sup>v₃ → 0 ⇔ c₃ = 0 ⇔ x(0) ∈ Span{v₁, v₂}.</p><p>Step 3. The matrix with rows v₁, v₂, x(0) must have determinant 0: ${E.html} = 0 ⇒ h = ${fs(h0)}.</p>`,
    _d:{A, x0, p} };
}),
mkH('54-13-hard-wronskian-vec','54-13',1,r=>{
  const t1=r.int(-4,4); let t2=r.int(-4,4); need(t2!==t1); const p1=r.int(-3,3), p2=-(t1+t2)-p1; const q=p1*p2-t1*t2; need(q!==0);
  const divs=[1,2,3,4,6].filter(d=>q%d===0); const a1=r.pick(divs)*r.pick([1,-1]), a2=q/a1; need(Math.abs(a2)<=8);
  const ea=r.int(-2,2), eb=r.int(-2,2);
  const tp1=lin([1,p1],['t','']), tp2=lin([1,p2],['t','']);
  return { prompt:`<p>x₁(t) = ${eT(ea)}${col([fs(a1), tp1].map(x=>x))}, x₂(t) = ${eT(eb)}${col([tp2, fs(a2)])}. Find all t where the Wronskian W[x₁, x₂](t) = 0.</p>`,
    kind:'list', unordered:true, answer:[t1,t2], hint:'W = det[x₁ x₂]. Since W vanishes at some points but not identically, x₁, x₂ cannot both solve one system x′ = A(t)x with A continuous on ℝ.',
    solution:`<p>Step 1. W(t) = det${mat([[`${fs(a1)}${eT(ea)}`,`(${tp2})${eT(eb)}`],[`(${tp1})${eT(ea)}`,`${fs(a2)}${eT(eb)}`]])} = ${eT(ea+eb)||'1'}·[${fs(a1*a2)} − (${tp1})(${tp2})].</p><p>Step 2. ${fs(a1*a2)} − (${lin([1,p1+p2,p1*p2],['t²','t',''])}) = −(${lin([1,-(t1+t2),t1*t2],['t²','t',''])}) = −(t ${t1<0?'+':'−'} ${Math.abs(t1)})(t ${t2<0?'+':'−'} ${Math.abs(t2)}); the exponential is never 0.</p><p>Step 3. W = 0 at t = ${fs(t1)} and t = ${fs(t2)}. (Abel/Liouville: for solutions of x′ = A(t)x, W is either never 0 or always 0 — so these are not both solutions of such a system on ℝ.)</p>`,
    _d:{a1, a2, p1, p2, ea, eb} };
}),
);
// ---------------- 54-14  (Fourier series on [−L, L]; f ~ a₀/2 + Σ aₙcos(nπx/L) + bₙsin(nπx/L))
const hL = L => L===Math.PI ? 'π' : fs(L);
const hHalf = (sg, L) => (sg<0?'−':'') + (L===Math.PI ? 'π/2' : fs(fr(L,2)));
const nArg = (n,L) => L===Math.PI ? (n===1?'x':n+'x') : `${n===1?'':n}πx/${L}`.replace('/1','');
G['54-14'].push(
mkH('54-14-hard-step-coef','54-14',0,r=>{
  const L=r.pick([Math.PI,1,2,3]); const sg=r.pick([1,-1]); const cf=fr(sg,2); const A=r.int(-4,4); let B=r.int(-4,4); need(B!==A); const n=r.int(1,6);
  const sinh=[0,1,0,-1][n%4]*sg, cosh=[1,0,-1,0][n%4], cn=n%2?-1:1;
  const a0=cf.add(1).mul(A).add(F1.sub(cf).mul(B)); const pa=fr((A-B)*sinh,n), pb=fr((A-B)*(cn-cosh),n);
  return { prompt:`<p>f(x) = ${fs(A)} for −${hL(L)} &lt; x &lt; ${hHalf(sg,L)}, and f(x) = ${fs(B)} for ${hHalf(sg,L)} &lt; x &lt; ${hL(L)} (extended with period ${L===Math.PI?'2π':2*L}). With f ~ a₀/2 + Σ [aₙcos(${nArg('n',L)}) + bₙsin(${nArg('n',L)})], find a₀, π·a${sub(n)} and π·b${sub(n)} (exact).</p>`,
    kind:'list', answer:[ans(a0),ans(pa),ans(pb)], hint:'Split each integral at the jump: aₙ = (1/L)[A∫cos + B∫cos], bₙ = (1/L)[A∫sin + B∫sin]; evaluate sin, cos of nπ·(jump/L).',
    solution:`<p>Step 1. a₀ = (1/L)∫f = ${fs(A)}·(1 ${sg<0?'−':'+'} 1/2) + ${fsp(B)}·(1 ${sg<0?'+':'−'} 1/2) = ${fs(a0)}.</p><p>Step 2. ∫cos(nπx/L)dx = (L/nπ)sin(nπx/L), so aₙ = (1/nπ)[${fs(A)}·sin(nπc/L) − ${fsp(B)}·sin(nπc/L)] with c/L = ${fs(cf)}: π·a${sub(n)} = (${fs(A-B)})·sin(${fs(cf.mul(n))}π)/${n} = ${fs(pa)}.</p><p>Step 3. ∫sin(nπx/L)dx = −(L/nπ)cos(nπx/L), so bₙ = (1/nπ)[${fs(A)}(cos nπ − cos(nπc/L)) + ${fsp(B)}(cos(nπc/L) − cos nπ)]: π·b${sub(n)} = (${fs(A-B)})(${cn} − ${fsp(cosh)})/${n} = ${fs(pb)}.</p>`,
    _d:{L, c:sg*L/2, A, B, n} };
}),
mkH('54-14-hard-symmetry','54-14',1,r=>{
  const L=r.int(1,3), al=rnz(r,-3,3), be=rnz(r,-3,3), ga=r.int(-3,3), n=r.int(1,5); const cn=n%2?-1:1;
  const a0=be*L+2*ga, an=fr(2*be*L*(cn-1),n*n), bn=fr(2*al*L*(-cn),n);
  return { prompt:`<p>f(x) = ${lin([al,be,ga],['x','|x|',''])} on [−${L}, ${L}] (extended with period ${2*L}). Using even/odd symmetry, find a₀, π²·a${sub(n)} and π·b${sub(n)} in f ~ a₀/2 + Σ [aₙcos(nπx/${L}) + bₙsin(nπx/${L})].</p>`,
    kind:'list', answer:[a0, ans(an), ans(bn)], hint:'Odd part (αx) gives only sines, even part (β|x| + γ) only cosines; for each use 2/L ∫₀ᴸ.',
    solution:`<p>Step 1. ${fs(al)}x is odd ⇒ contributes only to bₙ; ${lin([be,ga],['|x|',''])} is even ⇒ only to a₀, aₙ.</p><p>Step 2. a₀ = (2/${L})∫₀^${L}(${lin([be,ga],['x',''])})dx = ${fs(be)}·${L} + 2·${fsp(ga)} = ${a0}.</p><p>Step 3. aₙ = (2/${L})∫₀^${L} ${fs(be)}x cos(nπx/${L})dx = ${fs(2*be*L)}((−1)ⁿ − 1)/(n²π²) ⇒ π²a${sub(n)} = ${fs(an)}.</p><p>Step 4. bₙ = (2/${L})∫₀^${L} ${fs(al)}x sin(nπx/${L})dx = ${fs(2*al*L)}(−1)ⁿ⁺¹/(nπ) ⇒ πb${sub(n)} = ${fs(bn)}.</p>`,
    _d:{L, al, be, ga, n} };
}),
mkH('54-14-hard-convergence','54-14',2,r=>{
  const L=r.int(2,4), c=r.int(-L+1,L-1); const m1=r.int(-2,2), k1=r.int(-3,3), m2=r.int(-2,2), k2=r.int(-3,3);
  const f1=x=>m1*x+k1, f2=x=>m2*x+k2; need(f1(c)!==f2(c) || r.int(0,3)===0);
  const ep=r.pick([L,-L]); const xp=r.int(-L,L), j=r.pick([1,-1]); const X3=xp+2*L*j;
  const S=x=>{ if(x===-L||x===L) return fr(f1(-L)+f2(L),2); if(x===c) return fr(f1(c)+f2(c),2); return fr(x<c?f1(x):f2(x)); };
  const vals=[S(c),S(ep),S(xp)];
  return { prompt:`<p>f(x) = ${lin([m1,k1],['x',''])} for −${L} &lt; x &lt; ${fs(c)}, f(x) = ${lin([m2,k2],['x',''])} for ${fs(c)} &lt; x &lt; ${L}, and f has period ${2*L}. Its Fourier series converges at every x. Enter the values of the series at x = ${fs(c)}, x = ${fs(ep)} and x = ${fs(X3)}.</p>`,
    kind:'list', answer: ansL(vals), hint:'The series converges to [f(x⁺) + f(x⁻)]/2 of the PERIODIC extension: average at jumps, and at ±L average f(−L⁺) with f(L⁻). Reduce x by multiples of the period first.',
    solution:`<p>Step 1. x = ${fs(c)}: f(${fs(c)}⁻) = ${fs(f1(c))}, f(${fs(c)}⁺) = ${fs(f2(c))} ⇒ ${fs(vals[0])}.</p><p>Step 2. x = ${fs(ep)} (endpoint): the extension jumps between f(${L}⁻) = ${fs(f2(L))} and f(−${L}⁺) = ${fs(f1(-L))} ⇒ ${fs(vals[1])}.</p><p>Step 3. x = ${fs(X3)} = ${fs(xp)} ${j>0?'+':'−'} ${2*L} (one period): same as at x = ${fs(xp)} ⇒ ${fs(vals[2])}.</p>`,
    _d:{L, c, m1, k1, m2, k2, X:[c,ep,X3]} };
}),
mkH('54-14-hard-numeric-series','54-14',4,r=>{
  const fam=r.pick(['alt','oddeven']); let a,b,val,txt,steps;
  if(fam==='alt'){ a=r.int(-3,3); b=r.int(-3,3); need(a||b); need(a*2-b!==0); val=a*Math.PI*Math.PI/6-b*Math.PI*Math.PI/12;
    txt=`S = Σ<sub>n≥1</sub> (${lin([a,b],['','(−1)ⁿ'])})/n²`; steps=`Σ1/n² = π²/6 and Σ(−1)ⁿ/n² = −π²/12, so S = ${fs(a)}·π²/6 + ${fsp(b)}·(−π²/12)`; }
  else { a=rnz(r,-4,4); b=r.int(-4,4); val=a*Math.PI*Math.PI/8+b*Math.PI*Math.PI/24;
    txt=`S = ${fs(a)}·Σ<sub>n odd</sub> 1/n² ${b<0?'−':'+'} ${Math.abs(b)}·Σ<sub>n even, n≥2</sub> 1/n²`; steps=`odd: (π²/6 + π²/12)/2 = π²/8; even: (π²/6 − π²/12)/2 = π²/24, so S = ${fs(a)}·π²/8 + ${fsp(b)}·π²/24`; }
  return { prompt:`<p>Find the Fourier series of f(x) = x² on [−π, π] and use it (evaluate at suitable points) to compute ${txt}. Give S to three decimal places.</p>`,
    kind:'num', answer: val, hint:'x² = π²/3 + 4Σ(−1)ⁿcos(nx)/n². At x = π (continuous there) and x = 0 you get Σ1/n² and Σ(−1)ⁿ/n².',
    solution:`<p>Step 1. f is even: a₀ = (2/π)∫₀^π x²dx = 2π²/3, aₙ = (2/π)∫₀^π x²cos(nx)dx = 4(−1)ⁿ/n² (parts twice), bₙ = 0: x² = π²/3 + 4Σ(−1)ⁿcos(nx)/n².</p><p>Step 2. x = π (the periodic extension is continuous there): π² = π²/3 + 4Σ1/n² ⇒ Σ1/n² = π²/6. x = 0: 0 = π²/3 + 4Σ(−1)ⁿ/n² ⇒ Σ(−1)ⁿ/n² = −π²/12.</p><p>Step 3. ${steps} ≈ ${e3(val)}.</p>`,
    _d:{fam, a, b} };
}),
);

})();
