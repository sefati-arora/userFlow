const express=require("express")
const app=express();
const PORT=4002;
const fileUpload= require("express-fileupload");
const path=require("path")
const connectDB=require("./config/connectdb")
require('./model/index');
connectDB.connectDB();
const router=require('./router/userRouter')
 app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "views"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp/",
  })
);

app.use('/api', router);
app.get('/',(req,res)=>
{
    res.send("SERVER CREATED!")
});
app.listen(PORT,()=>
{
    console.log(`SERVER CREATED AT http://localhost:${PORT}`)
})