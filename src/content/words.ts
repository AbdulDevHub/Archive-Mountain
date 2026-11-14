/**
 * Common lowercase English words for generated lessons.
 * Source: hand-compiled for this project (no third-party word list), plus Xianxia vocabulary.
 * Only a-z; lessons filter this list down to the keys a learner has unlocked.
 */

const HOME_ROW = `
a as ad ah ha add all ask dad fad gal gas had has lad lag sad sag ash shall flask flash glass hall fall
salad lash dash gash hash half flag slag slash alas alfalfa gala falls halls asks adds dads lads glad sash
salsa lass gaff jag jags hag gag gags fads flags flasks salads skald flak dahl hah sash shad gall galls
`

const COMMON = `
the of and to in is you that it he was for on are with as his they be at one have this from or had by
word but what some we can out other were all there when up use your how said an each she which do their
time if will way about many then them write would like so these her long make thing see him two has look
more day could go come did number sound no most people my over know water than call first who may down
side been now find any new work part take get place made live where after back little only round man year
came show every good me give our under name very through just form sentence great think say help low line
differ turn cause much mean before move right boy old too same tell does set three want air well also play
small end put home read hand port large spell add even land here must big high such follow act why ask men
change went light kind off need house picture try us again animal point mother world near build self earth
father head stand own page should country found answer school grow study still learn plant cover food sun
four between state keep eye never last let thought city tree cross farm hard start might story saw far sea
draw left late run while press close night real life few north open seem together next white children begin
got walk example ease paper group always music those both mark often letter until mile river car feet care
second book carry took science eat room friend began idea fish mountain stop once base hear horse cut sure
watch color face wood main enough plain girl usual young ready above ever red list though feel talk bird
soon body dog family direct pose leave song measure door product black short numeral class wind question
happen complete ship area half rock order fire south problem piece told knew pass since top whole king space
heard best hour better true during hundred five remember step early hold west ground interest reach fast
verb sing listen six table travel less morning ten simple several vowel toward war lay against pattern slow
center love person money serve appear road map rain rule govern pull cold notice voice unit power town fine
certain fly fall lead cry dark machine note wait plan figure star box noun field rest correct able pound
done beauty drive stood contain front teach week final gave green oh quick develop ocean warm free minute
strong special mind behind clear tail produce fact street inch multiply nothing course stay wheel full force
blue object decide surface deep moon island foot system busy test record boat common gold possible plane
stead dry wonder laugh thousand ago ran check game shape equate hot miss brought heat snow tire bring yes
distant fill east paint language among grand ball yet wave drop heart present heavy dance engine position
arm wide sail material size vary settle speak weight general ice matter circle pair include divide syllable
felt perhaps pick sudden count square reason length represent art subject region energy hunt probable bed
brother egg ride cell believe fraction forest sit race window store summer train sleep prove lone leg
exercise wall catch mount wish sky board joy winter sat written wild instrument kept glass grass cow job
edge sign visit past soft fun bright gas weather month million bear finish happy hope flower clothe strange
gone jump baby eight village meet root buy raise solve metal whether push seven paragraph third shall held
hair describe cook floor either result burn hill safe cat century consider type law bit coast copy phrase
silent tall sand soil roll temperature finger industry value fight lie beat excite natural view sense ear
else quite broke case middle kill son lake moment scale loud spring observe child straight consonant nation
dictionary milk speed method organ pay age section dress cloud surprise quiet stone tiny climb cool design
poor lot experiment bottom key iron single stick flat twenty skin smile crease hole trade melody trip office
receive row mouth exact symbol die least trouble shout except wrote seed tone join suggest clean break lady
yard rise bad blow oil blood touch grew cent mix team wire cost lost brown wear garden equal sent choose
fell fit flow fair bank collect save control decimal gentle woman captain practice separate difficult doctor
please protect noon whose locate ring character insect caught period indicate radio spoke atom human history
effect electric expect crop modern element hit student corner party supply bone rail imagine provide agree
thus capital chair danger fruit rich thick soldier process operate guess necessary sharp wing create
neighbor wash bat rather crowd corn compare poem string bell depend meat rub tube famous dollar stream fear
sight thin triangle planet hurry chief colony clock mine tie enter major fresh search send yellow gun allow
print dead spot desert suit current lift rose continue block chart hat sell success company subtract event
particular deal swim term opposite wife shoe shoulder spread arrange camp invent cotton born determine
quart nine truck noise level chance gather shop stretch throw shine property column molecule select wrong
gray repeat require broad prepare salt nose plural anger claim continent oxygen sugar death pretty skill
women season solution magnet silver thank branch match suffix especially fig afraid huge sister steel
discuss forward similar guide experience score apple bought led pitch coat mass card band rope slip win
dream evening condition feed tool total basic smell valley nor double seat arrive master track parent shore
division sheet substance favor connect post spend chord fat glad original share station dad bread charge
proper bar offer segment duck instant market degree populate chick dear enemy reply drink occur support
speech nature range steam motion path liquid log meant quotient teeth shell neck
quiet calm still swift silent ancient eternal hidden secret sacred inner outer upper lower golden silver
jade sword blade spear bow arrow shield armor robe sash sleeve hat staff fan scroll brush ink paper seal
sect elder disciple master student teacher patriarch matriarch clan family hall court palace temple shrine
pavilion pagoda tower gate bridge stair step path road trail peak summit cliff ridge valley gorge canyon
cave grotto spring well pool pond lake river stream waterfall mist cloud fog rain thunder lightning storm
wind breeze snow frost ice flame fire ember ash smoke spark light shadow dark dawn dusk noon night moon sun
star sky heaven heavens earth world realm domain land sea ocean shore island isle mountain hill forest grove
bamboo pine plum peach lotus orchid blossom petal leaf root branch seed fruit herb grass moss vine reed
crane tiger dragon phoenix turtle serpent snake fox wolf deer horse ox carp koi bird sparrow eagle hawk
qi dao chi spirit soul heart mind body bone blood vein meridian core foundation breath pulse energy essence
cultivate cultivator cultivation meditate meditation breathe focus gather condense refine temper forge
ascend ascension rise climb soar fly float drift fall descend return wander travel journey quest seek
pill elixir cauldron furnace herbal talisman array formation scripture manual technique art method secret
tribulation trial test challenge battle duel fight strike block parry dodge guard defend attack
mortal immortal saint sage hermit monk nun warrior hero villain demon ghost beast spirit fairy
lantern bell drum flute zither incense tea cup bowl jar vase mirror lamp candle silk cloth thread needle
wisdom patience courage honor virtue fate destiny karma luck fortune power strength speed skill talent
`

/** Deduplicated list, home-row words first. */
export const WORDS: string[] = [...new Set(`${HOME_ROW} ${COMMON}`.split(/\s+/).filter((w) => /^[a-z]+$/.test(w)))]
