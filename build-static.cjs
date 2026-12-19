'use strict'
const fs=require('node:fs'),path=require('node:path')
const output=path.join(__dirname,'public')
fs.mkdirSync(output,{recursive:true})
fs.copyFileSync(path.join(__dirname,'CalcBuddy.html'),path.join(output,'index.html'))
console.log('Built standalone deployment in public/.')
