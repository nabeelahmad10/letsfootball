// Edit the lists here, then run: node config/build.mjs
import fs from 'node:fs';
const out=[];
const add=(source,group,text)=>text.trim().split('\n').forEach(l=>{const [name,slug,host,site]=l.trim().split('|');out.push({name,source,group,slug,...(host&&{host}),...(site&&{site})})});
add('greenhouse','product',`Okta|okta
MongoDB|mongodb
Zscaler|zscaler
Pure Storage|purestorage
Databricks|databricks
Stripe|stripe
Rubrik|rubrik
Coupang|coupang
Celonis|celonis
Fivetran|fivetran
GitLab|gitlab
Roblox|roblox
Truecaller|truecaller
Glean|gleanwork
Netskope|netskope
Toast|toast
Motive|gomotive
Commvault|commvault
Twilio|twilio
Elastic|elastic
Druva|druva
Anthropic|anthropic
Harness|harnessinc
Datadog|datadog
Agoda|agoda
Coinbase|coinbase
Samsara|samsara
Airbnb|airbnb
Figma|figma
Scale AI|scaleai
The Trade Desk|thetradedesk
HackerRank|hackerrank
Cloudflare|cloudflare
Pinterest|pinterest`);
add('greenhouse','finance',`Point72|point72
Squarepoint Capital|squarepointcapital
IMC Trading|imc
Arcesium|arcesiumllc
Tower Research Capital|towerresearchcapital
AQR Capital|aqr
Graviton Research Capital|gravitonresearchcapital
WorldQuant|worldquant
AlphaGrep|alphagrepsecurities
Jump Trading|jumptrading
Jane Street|janestreet`);
add('greenhouse','startup',`Razorpay|razorpaysoftwareprivatelimited
InMobi|inmobi
Glance|glance
Groww|groww
HighRadius|highradius
slice|slice`);
add('lever','startup',`CRED|cred
Meesho|meesho
Paytm|paytm
Hevo Data|hevodata
Zeta|zeta
MindTickle|mindtickle
FamPay|fampay`);
add('ashby','startup',`Sarvam AI|sarvam
Atlan|atlan
Navi|navi`);
add('ashby','product',`OpenAI|openai
Snowflake|snowflake
Tekion|tekion
ClickHouse|clickhouse
Notion|notion
Thoughtworks|thoughtworks`);
add('smartrecruiters','product',`Bosch|BoschGroup
NielsenIQ|NielsenIQ
Experian|Experian
Freshworks|Freshworks
Wise|Wise
Grab|Grab
Ubisoft|Ubisoft2
Visa|Visa`);
add('smartrecruiters','startup',`Swiggy|Swiggy
ixigo|ixigo
Upstox|Upstox
Whatfix|Whatfix`);
add('oracle','finance',`JPMorgan Chase|jpmc|jpmc.fa.oraclecloud.com|CX_1001
American Express|amex|egug.fa.us2.oraclecloud.com|CX_1
BNY|bny|eofe.fa.us2.oraclecloud.com|CX_1001
Goldman Sachs|goldman|hdpc.fa.us2.oraclecloud.com|LateralHiring
Nomura|nomura|fa-ewgu-saasfaprod1.fa.ocs.oraclecloud.com|CX_1`);
add('oracle','product',`Oracle|oracle|eeho.fa.us2.oraclecloud.com|CX_45001
Texas Instruments|ti|edbz.fa.us2.oraclecloud.com|CX
Honeywell|honeywell|ibqbjb.fa.ocs.oraclecloud.com|Honeywell`);
add('eightfold','product',`Microsoft|microsoft.com|apply.careers.microsoft.com
Qualcomm|qualcomm.com|careers.qualcomm.com`);
add('amazon','product','Amazon|amazon');
add('google','product','Google|google');
add('ibm','mass','IBM|ibm');
add('infosys','mass','Infosys|infosys');
add('successfactors','mass',`Deloitte|deloitte|southasiacareers.deloitte.com|/search/
EY|ey|careers.ey.com|/ey/search/`);
add('workday','mass',`Accenture|accenture|wd103|AccentureCareers
PwC (campus)|pwc|wd3|Global_Campus_Careers
DXC Technology|dxctechnology|wd1|DXCJobs`);
add('workday','finance',`Barclays|barclays|wd3|External_Career_Site_Barclays
Wells Fargo|wf|wd1|WellsFargoJobs
Morgan Stanley|ms|wd5|External
Citi|citi|wd5|2
Deutsche Bank|db|wd3|DBWebsite
NatWest Group|rbs|wd3|RBS
BlackRock|blackrock|wd1|BlackRock_Professional
State Street|statestreet|wd1|Global
Mastercard|mastercard|wd1|CorporateCareers
PayPal|paypal|wd1|jobs
FactSet|factset|wd108|FactSetCareers
S&P Global|spgi|wd5|SPGI_Careers
MSCI|msci|wd5|External
Morningstar|morningstar|wd5|morningstar
Northern Trust|ntrs|wd1|northerntrust
LSEG|lseg|wd3|Careers`);
add('workday','product',`Salesforce Futureforce Internships|salesforce|wd12|Futureforce_Internships
Salesforce Futureforce New Grad|salesforce|wd12|Futureforce_NewGradRoles
NVIDIA|nvidia|wd5|NVIDIAExternalCareerSite
Adobe|adobe|wd5|external_experienced
Adobe University|adobe|wd5|external_university
Walmart Global Tech|walmart|wd5|WalmartExternal
Target|target|wd5|targetcareers
Dell|dell|wd1|External
HP|hp|wd5|ExternalCareerSite
HPE|hpe|wd5|Jobsathpe
Intel|intel|wd1|External
Micron|micron|wd1|External
Samsung|sec|wd3|Samsung_Careers
Broadcom|broadcom|wd1|External_Career
Analog Devices|analogdevices|wd1|External
NXP|nxp|wd3|careers
Marvell|marvell|wd1|MarvellCareers
Cadence|cadence|wd1|External_Careers
Expedia|expedia|wd108|search
Cisco|cisco|wd5|Cisco_Careers
Autodesk|autodesk|wd1|Ext
CrowdStrike|crowdstrike|wd5|crowdstrikecareers
Red Hat|redhat|wd5|jobs
Workday|workday|wd5|Workday
Applied Materials|amat|wd1|External
Philips|philips|wd3|jobs-and-careers
Thomson Reuters|thomsonreuters|wd5|External_Career_Site
Equinix|equinix|wd1|External
Motorola Solutions|motorolasolutions|wd5|Careers
PTC|ptc|wd1|PTC`);
fs.writeFileSync(new URL('./companies.json',import.meta.url),JSON.stringify(out,null,1));console.log(out.length,'sources');
