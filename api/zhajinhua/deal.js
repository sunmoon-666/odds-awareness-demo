const { zhajinhuaForcedDeal } = require('../../lib/deals');
module.exports = (req,res) => {
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  return res.status(200).json(zhajinhuaForcedDeal());
};

