'use strict'
const fs=require('node:fs'),path=require('node:path')
const output=path.join(__dirname,'public')
fs.mkdirSync(output,{recursive:true})
fs.copyFileSync(path.join(__dirname,'CalcBuddy.html'),path.join(output,'index.html'))
fs.cpSync(path.join(__dirname,'assets'),path.join(output,'assets'),{recursive:true})
fs.copyFileSync(path.join(__dirname,'manifest.webmanifest'),path.join(output,'manifest.webmanifest'))
console.log('Built standalone deployment in public/.')
