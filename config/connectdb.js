const Sequelize=require("sequelize");
const sequelize=new Sequelize("userFlow","root","password",
    {
        host:"localhost",
        dialect:"mysql"
    }
);
const connectDB=async()=>
{
    await sequelize .authenticate().then(
        async()=>
        {
            await sequelize.sync({alter:false});
            console.log("Database connected and sync")
        }
    ).catch((error)=>
    {
        console.log("error while connecting DB",error)
    }
)

}
module.exports=
{
    connectDB:connectDB,
    sequelize:sequelize
}