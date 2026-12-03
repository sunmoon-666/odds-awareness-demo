const { doudizhuDeal } = require('../../lib/deals');
module.exports = (req,res) => {
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  const {bias,direction}=req.body||{};
  if(!Number.isInteger(bias)||bias<0||bias>100||!['player','against'].includes(direction))return res.status(400).json({error:'bias must be 0..100 and direction must be player or against'});
  return res.status(200).json({...doudizhuDeal(bias,direction),direction,requestedBias:bias});
};

