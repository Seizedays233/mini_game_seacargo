'use strict'
const cloud=require('wx-server-sdk')
const {merge}=require('./archive')
const createHarbor=require('./service')
cloud.init({env:cloud.DYNAMIC_CURRENT_ENV})
exports.main=createHarbor(cloud,merge,{groupRevival:process.env.HARBOR_GROUP_REVIVAL==='1'})
