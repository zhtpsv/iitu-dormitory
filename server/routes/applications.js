import express from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import Application from '../models/Application.js';
import {notifyAdmins, notifyUser} from '../services/notificationService.js';
import {protect, adminOnly} from '../middleware/auth.js';
const router=express.Router();
const studentOnly=(req,res,next)=>req.user.role==='student'?next():res.status(403).json({message:'Student access required'});
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:8*1024*1024,files:1,fields:10,fieldSize:4096}});
router.use(protect);
router.post('/',studentOnly,(req,res,next)=>upload.single('document')(req,res,err=>err?res.status(400).json({message:err.message}):next()),async(req,res)=>{
  try {
    const fields={};
    for(const key of ['studentId','course','program','registrationCity','category']){
      const value=req.body[key];
      if(typeof value!=='string'||!value.trim()||value.length>300) return res.status(400).json({message:`Invalid ${key}`});
      fields[key]=value.trim();
    }
    if(!['1','2','3','4'].includes(fields.course)||!['none','orphan','disability','parent_disability','kandas','serpin','altyn','rural','social'].includes(fields.category)) return res.status(400).json({message:'Invalid course or category'});
    const data={...fields,owner:req.user._id,fullName:req.user.fullName,email:req.user.email};
    if(fields.category!=='none'){
      if(!req.file||!['application/pdf','image/jpeg','image/png'].includes(req.file.mimetype)) return res.status(400).json({message:'Upload a PDF, JPG or PNG document'});
      const payload=new FormData();
      payload.append('document',new Blob([req.file.buffer],{type:req.file.mimetype}),req.file.originalname);
      payload.append('applicationData',JSON.stringify({...fields,fullName:data.fullName,email:data.email}));
      const response=await fetch('http://localhost:3001/api/analyze-document',{method:'POST',body:payload,signal:AbortSignal.timeout(120000)});
      const result=await response.json();
      if(!response.ok||!result.success||!result.result||typeof result.result!=='object') return res.status(502).json({message:'Document screening failed. Please try again.'});
      data.documentName=req.file.originalname;
      data.aiResult={...result.result,requiresHumanReview:true};
      data.aiStatus=typeof result.result.status==='string'?result.result.status:'Manual review';
    }
    const application = await Application.create(data);
    await notifyAdmins(
      "New dormitory application",
      `${req.user.fullName} submitted an application.`,
      "application",
      "/applications"
    );
    res.status(201).json(application);
  }catch(err){console.error('Application submission:',err.message);res.status(500).json({message:'Application submission failed. Check backend logs.'});}
});
router.get('/my',studentOnly,async(req,res)=>{try{res.json(await Application.find({owner:req.user._id}).sort({createdAt:-1}));}catch{res.status(500).json({message:'Cannot load applications'});}});
router.get('/',adminOnly,async(req,res)=>{try{res.json(await Application.find().sort({createdAt:-1}));}catch{res.status(500).json({message:'Cannot load applications'});}});
router.get('/:id',async(req,res)=>{try{if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({message:'Invalid ID'});const item=await Application.findOne({_id:req.params.id,...(req.user.role==='admin'?{}:{owner:req.user._id})});if(!item)return res.status(404).json({message:'Application not found'});res.json(item);}catch{res.status(500).json({message:'Cannot load application'});}});
router.patch('/:id/status',adminOnly,async(req,res)=>{try{if(!mongoose.isValidObjectId(req.params.id)||!['Pending','Under review','Approved','Rejected'].includes(req.body.status))return res.status(400).json({message:'Invalid ID or status'});const item=await Application.findByIdAndUpdate(req.params.id,{$set:{status:req.body.status}},{new:true,runValidators:true});if(!item)return res.status(404).json({message:'Application not found'});await notifyUser(
      item.owner,
      "Application updated",
      `Your application status is now ${item.status}.`,
      "application",
      "/"
    );
    res.json(item);}catch{res.status(500).json({message:'Cannot update application'});}});
export default router;
