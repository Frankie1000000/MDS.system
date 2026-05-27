const User=require('../models/User');
const bcrypt=require('bcryptjs');
exports.register=async(req,res)=>{
const data=req.body;
data.password=await bcrypt.hash(data.password,10);
const user=await User.create(data);
res.json(user);
};
exports.login=async(req,res)=>{
res.json({message:'Login success'});
};