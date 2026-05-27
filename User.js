const mongoose=require('mongoose');
module.exports=mongoose.model('User',new mongoose.Schema({
fullName:String,idNo:String,email:String,contact:String,
course:String,password:String,regNo:String
},{timestamps:true}));