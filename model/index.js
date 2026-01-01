const Sequelize=require("sequelize");
const sequelize=require('../config/connectdb').sequelize;

module.exports=
{
    userModel:require('./userModel')(Sequelize,sequelize,Sequelize.DataTypes),
    bookingModel:require('./bookingModel')(Sequelize,sequelize,Sequelize.DataTypes),
    reviewModel:require('./reviewModel')(Sequelize,sequelize,Sequelize.DataTypes),
    faqAndHelpModel:require('./faqAndHelpModel')(Sequelize,sequelize,Sequelize.DataTypes),
    contactUsModel:require('./contactUsModel')(Sequelize,sequelize,Sequelize.DataTypes),
    notificationModel:require('./notificationModel')(Sequelize,sequelize,Sequelize.DataTypes),
    portfolioModel:require('./portfolioModel')(Sequelize,sequelize,Sequelize.DataTypes),
    transactionModel:require('./transactionModel')(Sequelize,sequelize,Sequelize.DataTypes)
}