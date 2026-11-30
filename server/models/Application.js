import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  owner: {type: mongoose.Schema.Types.ObjectId, ref:'User', required:true, index:true},
  fullName: {type:String, required:true}, email:{type:String, required:true},
  studentId:{type:String, required:true}, course:{type:String, enum:['1','2','3','4'], required:true},
  program:{type:String, required:true}, registrationCity:{type:String, required:true},
  category:{type:String, enum:['none','orphan','disability','parent_disability','kandas','serpin','altyn','rural','social'], required:true},
  documentName:{type:String, default:null}, aiResult:{type:mongoose.Schema.Types.Mixed, default:null},
  aiStatus:{type:String, default:'Not required'},
  status:{type:String, enum:['Pending','Under review','Approved','Rejected'], default:'Pending'}
}, {timestamps:true, toJSON:{transform(doc,ret){ret.id=String(ret._id); delete ret._id; delete ret.__v; return ret;}}});
export default mongoose.model('Application',schema);
