require("dotenv").config();
const Models=require('../model/index');
const Joi=require("joi");
const jwt=require("jsonwebtoken")
const helper=require('../helper/validation')
const commonHelper=require('../helper/commonHelper')
const stripe = require("stripe")(process.env.STRIPE_SK);
const argon2=require("argon2");
const otpManager = require("node-twillo-otp-manager")(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
  process.env.TWILIO_SERVICE_SID
);

module.exports={
    login: async (req, res) => {
    try {
      const schema=Joi.object({
        email:Joi.string().required(),
        password:Joi.string().required()
      });
      const payload=await helper.validationJoi(req.body, schema)
      const{email,password}=payload;
      const hash=await argon2.hash(password)
       const customer = await stripe.customers.create({
        description: "anything",
        email: email,
      });
      const user=await Models.userModel.create({
        email,
        password:hash,
         customerId: customer.id,
      })
      const token=jwt.sign({id:user.id},process.env.SECRET_KEY)
      return res.status(200).json({message:"LOGIN",user,token})
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR" });
    }
  },
  signUp:async(req,res)=>
  {
    try
    {
       const schema=Joi.object({
        fullName:Joi.string().required(),
        email:Joi.string().required(),
        countryCode:Joi.string().required(),
        phoneNumber:Joi.string().required(),
        deviceToken:Joi.string().required(),
        role:Joi.string().required()
       });
       const payload=await helper.validationJoi(req.body,schema)
       const{fullName,email,countryCode,phoneNumber,deviceToken,role}=payload;
       const file=req.files?.profileImage
       const path=await commonHelper.fileUpload(file);
       const user=await Models.userModel.create({
        fullName,email,phoneNumber,countryCode,profileImage:path,deviceToken,role
       });
       const phone=countryCode+phoneNumber
       const otpsend=await otpManager.sendOTP(phone)
       console.log(otpsend)
       const token=jwt.sign({id:user.id},process.env.SECRET_KEY)
       const update=await Models.userModel.findOne({where:{id:user.id}})
       if(!update)
       {
        return res.status(404).json({message:"USER NOT FOUND!"})
       }
       await Models.userModel.update({isProfileCompleted:1},{where:{id:user.id}})
       const updateUser=await Models.userModel.findOne({where:{id:user.id}})
       return res.status(200).json({message:"USER SIGN UP:",updateUser,token})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  editProfile:async(req,res)=>
  {
    try
    {
      const userId=req.user.id;
      const{fullName,email,countryCode,phoneNumber}=req.body;
      const user=await Models.userModel.findOne({where:{id:userId}})
      if(!user)
      {
        return res.status(404).json({message:"USER NOT FOUND!"})
      }
      const file=req.files?.profileImage;
      const path=await commonHelper.fileUpload(file)
       await Models.userModel.update({fullName,email,countryCode,phoneNumber,profileImage:path},{where:{id:user.id}})
       const update=await Models.userModel.findOne({where:{id:user.id}})
       return res.status(200).json({message:"PROFILE UPDATED",update})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  logOut:async(req,res)=>
  {
    try
    {
     const userId=req.user.id;
     const user=await Models.userModel.findOne({where:{id:userId}})
     if(!user)
     {
        return res.status(404).json({message:"USER NOT FOUND!"})
     }
     await Models.userModel.update({deviceToken:null},{where:{id:userId}})
     const Update=await Models.userModel.findOne({where:{id:userId}})
     return res.status(200).json({message:"LOGOUT:",Update})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  accountDelete:async(req,res)=>
  {
    try
    {
       const userId=req.user.id;
       const user=await Models.userModel.findOne({where:{id:userId}})
       if(!user)
       {
        return res.status(404).json({message:"USER NOT FOUND!"})
       }
       await Models.userModel.destroy({where:{id:userId}})
       const userdelete=await Models.userModel.findOne({where:{id:userId}})
       return res.status(200).json({message:"user account deleted!",userdelete})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  forgetPassword:async(req,res)=>
  {
    try
    {
       const schema=Joi.object({
        email:Joi.string().required(),
        password:Joi.string().required()
       });
       const payload=await helper.validationJoi(req.body,schema);
       const{email,password}=payload;
         const otp = Math.floor(1000 + Math.random() * 9000);
         const hash=await argon2.hash(password)
         const user=await Models.userModel.create({
            email,password:hash
         })
         const otpgenerate=await commonHelper.otpSendLinkHTML(req,email,otp)
         console.log(otpgenerate);
         return res.status(200).json({message:"PASSWORD RESTORED!",user})
    }
    catch(error)
    {
        return res.status(500).json({message:"ERROR",error})
    }
  },
  changePassword:async(req,res)=>
  {
    try
    {
        const schema = Joi.object({
        oldpassword: Joi.string().required(),
        newpassword: Joi.string().min(6).required(),
        confirmPassword: Joi.string().valid(Joi.ref("newpassword")).required(),
      });
      const payload = await helper.validationJoi(req.body, schema);
      const { oldpassword, newpassword } = payload;
      const id = req.user.id;
      const user = await Models.userModel.findOne({ where: { id } });
      if (!user) {
        return res.status(404).json({ message: "USER NOT FOUND!" });
      }
      console.log("userPassword", user.password);
      console.log("old", oldpassword);
      const validpassword = await argon2.verify(
        user.password.trim(),
        oldpassword.trim()
      );
      if (!validpassword) {
        return res.status(404).json({ message: "INVALID PASSWORD" });
      }
      const hashedPassword = await argon2.hash(newpassword, {
        type: argon2.argon2id,
        memoryCost: 2 ** 16,
        timeCost: 3,
        parallelism: 1,
      });
      const existuser = await Models.userModel.update(
        { password: hashedPassword },
        { where: { id: id } }
      );
      return res.status(200).json({ message: "PASSWORD CHANGED!", existuser });

    } 
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  bookingCreation:async(req,res)=>
  {
    try
    {
        const userId=req.user.id;
        const{fullName,mobileNumber,likeToGet,placement,style,dateforBooking,timeforBooking}=req.body
          const user=await Models.userModel.findOne({where:{id:userId}})
          if(!user)
          {
            return res.status(404).json({message:"USER NOT FOUND!"})
          }
      const booking=await Models.bookingModel.create({userId,
          fullName,mobileNumber,likeToGet,placement,style,dateforBooking,timeforBooking
      });
      const notify=await Models.notificationModel.create({
        receiverId:user.id,
        comment:"BOOKING CREATED!"
      })
      return res.status(200).json({message:"BOOKING CREATED!",booking,notify})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  reviewCreate:async(req,res)=>
  {
    try
    {
       const userId=req.user.id;
       const {bookingId,message,rating}=req.body;
       const user=await Models.userModel.findOne({where:{id:userId}})
       if(!user)
       {
        return res.status(404).json({message:"USER NOT FOUND!"})
       }
       const booking=await Models.bookingModel.findOne({where:{id:bookingId}})
       if(!booking)
       {
        return res.status(404).json({message:"BOOKING NOT FOUND!"})
       }
       const review=await Models.reviewModel.create({
        userId,
        bookingId,
        message,
        rating
       });
       return res.status(200).json({message:"REVIEW CREATED!",review})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  fetchArtist:async(req,res)=>
  {
    try
    {
      const artist=await Models.userModel.findAll({where:{role:1}})
      if(!artist)
      {
        return res.status(404).json({message:"NO ARTIST FOUND!"})
      }
      return res.status(200).json({message:"OUR ARTIST:",artist})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  paymentOnCash:async(req,res)=>
  {
    try
    {
       const userId=req.user.id;
       const{bookingId,currency,Amount}=req.body;
       const user=await Models.userModel.findOne({where:{id:userId}})
       if(!user)
       {
        return res.status(404).json({message:"USER NOT FOUND!"})
       }
       const booking=await Models.bookingModel.findOne({where:{id:bookingId}})
       if(!booking)
       {
        return res.status(404).json({message:"BOOKING NOT FOUND!"})
       }
       const payment=await Models.transactionModel.create({
        userId:user.id,
        bookingId:booking.id,
        currency,
        Amount
       })
        await Models.transactionModel.update({paymentStatus:0,paymentMethod:1},{where:{id:payment.id}})
         const update=await Models.transactionModel.findOne({where:{id:payment.id}})   
       return res.status(200).json({message:"PAYMENT CREATED:",payment,update})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  createStripe:async(req,res)=>
  {
    try
    {
      let response=
      {
         SK: process.env.STRIPE_SK,
        PK: process.env.STRIPE_PK,
      }
      return res.status(200).json({message:"STRIPE CREATED AND DETAILS:",response})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  createCard:async(req,res)=>
  {
    try
    {
       const response=await commonHelper.createcard(
           req.user.customerId,
        req.body.cardToken
       );
       if(!response)
       {
        return res.status(404).json({message:"error in creation"})
       }
       return res.status(200).json({message:"CARD DETAILS:",response})
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
   getToken: async (req, res) => {
    try {
      const token = { id: "tok_visa" };
      console.log("TEST CARD", token.id);
      return res.status(200).json({ message: "TOKEN", token });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR" });
    }
  },
  cardList: async (req, res) => {
    try {
      const paymentMethods = await stripe.paymentMethods.list({
        customer: req.user.customerId,
        type: "card",
      });
      const customer = await stripe.customers.retrieve(req.user.customerId);
      const defaultpaymentMethodId =
        customer.invoice_settings.default_payment_method;
      console.log("defaultpayment", defaultpaymentMethodId);
      const cardsWithDefaultFlag = paymentMethods.data.map((card) => {
        const isDefault = card.id === defaultpaymentMethodId;
        console.log(`Card ID: ${card.id}, Is Default: ${isDefault}`);
        return {
          ...card,
          isDefault,
        };
      });
      return res
        .status(200)
        .json({ message: "CARD LIST:", cardsWithDefaultFlag });
    } catch (error) {
      console.log(error);
      return res.status(500).json({ message: "ERROR", error });
    }
  },
  createPayment:async(req,res)=>
  {
    try
    {
       const{Amount,cardId}=req.body;
       const response=await stripe.paymentIntents.create({
         Amount: parseInt(Amount * 100),
        currency: "usd",
        customer: req.user.customerId,
        payment_method: cardId,
        confirm: true,
        return_url: "http://localhost:3000/users/cmcUser",
       })
       return res.status(200).json({message:"PAYMENT CREATE:",response})
    } 
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  },
  stripeIntent:async(req,res)=>
  {
    try
    {
         let userDetail = await Models.userModel.findOne({
        where: { id: req.user.id },
      });
      const stripeCustomerId = userDetail.customerId;
      const ephemeralKey = await stripe.ephemeralKeys.create(
        {
          customer: stripeCustomerId,
        },
        { apiVersion: "2023-10-16" }
      );
      const paymentIntent = await stripe.paymentIntents.create({
        amount: parseInt(req.body.amount) * 100,
        currency: "usd",
        customer: stripeCustomerId,
        automatic_payment_methods: {
          enabled: true,
        },
      });
      let result = {
        paymentIntent: paymentIntent.client_secret,

        ephemeralKey: ephemeralKey.secret,

        customer: userDetail.customerId,

        publishableKey: process.env.STRIPE_PK,

        transactionId: paymentIntent.id,
      };
      const { bookingId } = req.body;
      let bookingDetails = await Models.bookingModel.findOne(
        { where: { id: bookingId } }
      );
      let objectToSave = {
        userId: req.user.id,
        bookingId: bookingDetails,
        amount: req.body.amount,

        chargeAmount: req.body.chargeAmount,

        transactionId: paymentIntent.id,

        description: `You received ${parseInt(req.body.amount)} $`,
      };

      await Models.transationModel.create(objectToSave);
      return res.status(200).json({ message: "DATA INTENT", result });
    }
    catch(error)
    {
        console.log(error)
        return res.status(500).json({message:"ERROR",error})
    }
  }
}