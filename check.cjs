const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const source=read('app.js')
const elements={},store={}
const element=()=>({classList:{toggle(){}},style:{},children:[],setAttribute(){},removeAttribute(){},scrollIntoView(){},blur(){},focus(){}})
const ctx={document:{body:element(),getElementById(id){return elements[id]??=element()},querySelectorAll(){return []},addEventListener(){}},window:{scrollTo(){}},localStorage:{getItem(k){return store[k]??null},setItem(k,v){store[k]=v}},console,Math,setTimeout(){},clearTimeout(){}}
vm.createContext(ctx)
const run=s=>vm.runInContext(s,ctx)
run(source)
run("go('notes')")
for(const [input,expected] of [['2+3*4','14'],['sin(pi/4)+2^3','8.70710678119'],['-2^2','-4'],['sqrt(9)','3'],['2x+1=5','x = 2']])assert.equal(run('calculate('+JSON.stringify(input)+')'),expected)
assert.equal(run('ev(diff(parse("x^2")),4)'),8)
assert.equal(run('ev(integ(parse("x^2")),3)'),9)
for(let [q,id] of [['tay','taylor'],['MVT','lagrange'],['matri','det'],['eige','eigen'],['roll','rolle']])assert.ok(run('matchesFor('+JSON.stringify(q)+').some(n=>n.id==="'+id+'")'))
run("choose('taylor')")
assert.ok(elements.results.innerHTML.includes('Related notes'))
run("go('code')")
for(const [q,id] of [['fib','Fibonacci'],['lcm','LCM'],['hcf','GCD'],['sort','Bubble']])assert.equal(run('matchesFor("'+q+'")[0].id'),id)
run("choose('Fibonacci')")
assert.ok(elements.results.innerHTML.includes('fibonacci'))
run('for(let x of algorithms)for(let l of Object.keys(templates)){if(!snippet(x.id,l))throw Error(x.title)}')
run("go('calc');key('2');key('+');key('7');key('=')")
assert.equal(run('answer'),'9')
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
for(const file of ['app.js','drive-core.js','library.js']){
 const script=read(file)
 new vm.Script(script)
 html=html.replace('<script src="'+file+'"></script>',()=>'<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
}
fs.writeFileSync(path.join(__dirname,'CalcBuddy.html'),html)
console.log('Calculator, topics, algorithm and template checks passed. Built CalcBuddy.html.')

const checks=[
 ["Fibonacci","fibonacci(10)",55],["LCM","lcm(12,18)",36],["GCD","gcd(48,18)",6],
 ["Factorial","factorial(5)",120],["Prime","isPrime(29)",true],["Binary","binarySearch([2,4,8],8)",2],
 ["Linear","linearSearch([8,1,4],1)",1],["Power","power(2,8)",256],["Sum","digitSum(1234)",10],["Reverse","reverseInteger(1230)",321]]
for(const [id,call,expected] of checks)assert.equal(vm.runInNewContext(run("snippet('"+id+"','JavaScript')")+'\n'+call),expected)
for(const [id,fn] of [['Bubble','bubbleSort'],['Insertion','insertionSort']])assert.equal(vm.runInNewContext(run("snippet('"+id+"','JavaScript')")+'\nlet a=[5,7,4];'+fn+'(a);a.join()'),'4,5,7')
console.log("12 JavaScript examples passed.")
