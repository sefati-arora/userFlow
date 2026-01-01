require("dotenv").config();
const Models=require('../model/index');
const helper=require('../helper/validation')
const commonHelper=require('../helper/commonHelper')
const Joi=require("joi")
const jwt=require("jsonwebtoken")
const argon2=require("argon2");
const otpManager = require("node-twillo-otp-manager")(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
  process.env.TWILIO_SERVICE_SID
);
Models.userModel.hasMany(Models.portfolioModel, {
  foreignKey: "userId",
  as: "portfolios"
});
Models.portfolioModel.belongsTo(Models.userModel, {
  foreignKey: "userId",
  as: "user"
});
Models.userModel.hasMany(Models.bookingModel,{
    foreignKey:"userId",
    as:"booking:"
})
Models.bookingModel.belongsTo(Models.userModel,{
    foreignKey:"userId",
    as:"userDetails:"
})

module.exports=
{
   profile:async(req,res)=>
   {
    try
    {
       const userId=req.user.id;  
        const schema = Joi.object({
           fullName:Joi.string().required(),
           email:Joi.string().required(),
           phoneNumber:Joi.string().required(),
           Bio:Joi.string().required()
      });
      const payload = await helper.validationJoi(req.body, schema);
      let file = req.files?.file;
      console.log(">>>>", file);
      if (!file) {
        return res.status(404).json({ message: "FILE NOT FOUND" });
      }
      if (!Array.isArray(file)) {
        file = [file];
      }
      const profile= await Models.userModel.create({
         fullName:payload.fullName,
         email:payload.email,
         phoneNumber:payload.phoneNumber,
         Bio:payload.Bio
      });
      for (let i = 0; i < file.length; i++) {
        const path = await commonHelper.fileUpload(file[i]);
        await Models.portfolioModel.create({
         userId:userId,
          portfolioImage: path,
        });
        console.log("portfolioImages get:")
      }
      return res.status(200).json({ message: "PROFILE CREATED", profile});
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
   },
   profileDetails:async(req,res)=>
   {
    try
    {
      const userId=req.user.id;
      const user=await Models.userModel.findOne({where:{id:userId},
           include:[{
            model:Models.portfolioModel,
            as:"portfolios"
       } ]
     })
     return res.status(200).json({message:"USER DETAILS:",user})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
   },
   faqCreation:async(req,res)=>
   {
    try
    {
        const schema=Joi.object({
            question:Joi.string().required(),
            answer:Joi.string().required()
        });
        const payload=await helper.validationJoi(req.body,schema)
        const{question,answer}=payload;
        const faqCreation=await Models.faqAndHelpModel.create({
            question,answer
        });
        return res.status(200).json({message:"FAQ CREATED!",faqCreation})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
   },
   contactUs:async(req,res)=>
   {
    try
    {
      const schema=Joi.object({
        fullName:Joi.string().required(),
        email:Joi.string().required(),
        phoneNumber:Joi.string().required(),
        message:Joi.string().required()
      });
      const payload=await helper.validationJoi(req.body,schema)
      const{fullName,email,phoneNumber,message}=payload;
      const contact=await Models.contactUsModel.create({
         fullName,email,phoneNumber,message
      })
      return res.status(200).json({message:"CONTACT FORM:",contact})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
   },
   bookingDetails:async(req,res)=>
   {
      try
      {
         const userId=req.user.id;
         const user=await Models.userModel.findOne({where:{id:userId},
        include:[
            {
                model:Models.bookingModel,
                as:"booking:",
                attributes:['tattooType','dateforBooking','timeforBooking']
            }
        ]})
        return res.status(200).json({message:"BOOKING DETAILS:",user})
      }
      catch(error)
      {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
      }
   },
   fetchBooking:async(req,res)=>
   {
    try
    {
       const booking=await Models.bookingModel.findAll()
       return res.status(200).json({message:"BOOKING ARE:",booking})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
   }
}