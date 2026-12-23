/* The community pages. Each story is written from published history and ethnography,
   in plain words, and stays general: no seller, artisan or village is named for them. */

export const COMMUNITY_INTRO=[
  'India is home to hundreds of communities, and each one has its own way of seeing the world: its own songs, festivals, gods, colours and crafts.',
  'Many of the things you will find here began as part of daily life. A pattern painted on a wall for a festival, a mirror stitched onto a skirt, a metal ornament worn every day.',
  'Learning where a piece comes from, and who has carried the skill for generations, turns a purchase into a small window on another way of life.',
  'Exploring these communities also helps keep their art alive. When people know and value the work, younger artisans have a reason to carry it on.',
];

export type Story={title:string,text:string[]};
export type CommunityInfo={short:string,stories:Story[]};

export const COMMUNITY_INFO:Record<string,CommunityInfo>={
  Gond:{
    short:'One of the largest Adivasi communities of India, from the forests and hills of central India, known today for paintings made of fine dots and lines.',
    stories:[
      {title:'Where they come from',text:[
        'The Gond live across central India, mostly in Madhya Pradesh, Chhattisgarh, Maharashtra, Telangana and Odisha. The name is often linked to "Kond", a Dravidian word for the green hills where they have lived for centuries.',
        'Much of this region was once called Gondwana, the land of the Gonds, and the name is still used for the old landmass that geologists study.']},
      {title:'Their history',text:[
        'Between the 14th and 18th centuries, Gond rulers held kingdoms such as Garha-Mandla, Deogarh, Kherla and Chanda, with forts, lakes and temples that still stand.',
        'Rani Durgavati of Garha-Mandla is remembered for leading her army against the Mughals in 1564. After the Marathas and later the British took these lands, most Gond families returned to farming and forest life.']},
      {title:'Traditions and way of life',text:[
        'The Gond speak Gondi, a Dravidian language, along with the languages of the states they live in. Their faith is closely tied to nature: Bada Dev, the great god, is worshipped under the saja tree, and trees, rivers and animals are treated with respect.',
        'Songs and stories are kept alive by the Pardhan, a group within the Gond who were the community\'s bards and sang its history to the music of the bana, a stringed instrument.']},
      {title:'Art, craft and work',text:[
        'Gond homes were decorated with digna, geometric patterns painted on walls and floors for festivals and weddings, using clay, charcoal, coloured soil and plant colours.',
        'The figures are filled with dots, dashes, fish scales and fine lines. Each painter develops a personal pattern, so the style of an artist can be recognised. Alongside art, most Gond families farm and gather forest produce such as mahua, tendu leaves and honey.']},
      {title:'How the tradition has changed',text:[
        'In the early 1980s, the young painter Jangarh Singh Shyam from Patangarh village in Mandla was invited to Bharat Bhavan in Bhopal. He moved the old wall patterns onto paper and canvas with bright acrylic colours, and a new school of Gond painting grew around him.',
        'Today Gond art appears on canvases, books, diaries, lamp shades and plates, and Gond painters have shown their work in India and abroad, while the stories they paint still come from the forest.']},
    ]},
  Banjara:{
    short:'Once travelling traders who carried grain and salt across India, the Banjara are known for bright mirror-work embroidery and heavy silver ornaments.',
    stories:[
      {title:'Where they come from',text:[
        'The Banjara, also called Lambadi, Lambani or Gor, trace their roots to Rajasthan. For centuries they moved across India in large caravans of bullocks, and many now live in Telangana, Karnataka, Maharashtra, Andhra Pradesh and Rajasthan.',
        'Their settlements are called tandas, and their language, Gor Boli, is related to Rajasthani.']},
      {title:'Their history',text:[
        'Banjara caravans carried grain, salt and other goods over long distances, and supplied armies during Mughal and later times. Some caravans had thousands of animals.',
        'Railways and new roads in the 19th century ended the caravan trade. Under British rule many Banjara groups were wrongly labelled under the Criminal Tribes Act of 1871, a law later repealed. Families settled down and turned to farming, labour and craft.']},
      {title:'Traditions and way of life',text:[
        'Sant Sevalal Maharaj, born in the 18th century, is deeply respected as a guide of the community. Teej, when young women grow wheat seedlings in baskets and sing and dance together, is one of the most loved festivals.',
        'Songs, dances and stories are shared in Gor Boli, and the tanda remains the centre of social life.']},
      {title:'Art, craft and work',text:[
        'Banjara women are known for their dress: a wide skirt, a backless blouse and a head cloth, covered with embroidery, small mirrors, cowrie shells, coins and tassels. Each stitch pattern has a name and is passed from mother to daughter.',
        'Heavy silver and oxidised metal ornaments, bangles, anklets and hair pieces complete the look. Lambani embroidery from Sandur in Karnataka has a Geographical Indication tag.']},
      {title:'How the tradition has changed',text:[
        'Fewer women wear the full traditional dress every day, but the embroidery has found new life on bags, cushion covers, wall hangings and jackets.',
        'The ornaments now come in lighter oxidised metal as well as silver, so the same designs can be worn and bought by many more people.']},
    ]},
  Bhil:{
    short:'One of the largest tribal communities of India, famous as archers in history and today for colourful dot paintings and Pithora art.',
    stories:[
      {title:'Where they come from',text:[
        'The Bhil live mainly in Madhya Pradesh, Gujarat, Rajasthan and Maharashtra, in the hills of the Vindhya and Satpura ranges and the Aravallis. They are among the largest tribal communities in India.',
        'The name is often traced to "bil", a Dravidian word for bow, because the Bhil were known as skilled archers.']},
      {title:'Their history',text:[
        'Bhil archers are mentioned in old stories and songs across western India. In 1576 Bhil fighters stood with Maharana Pratap of Mewar at the battle of Haldighati, and a Bhil warrior appears on the coat of arms of Mewar.',
        'Over time many Bhil families lost access to the forests they lived from, and turned to farming and wage work.']},
      {title:'Traditions and way of life',text:[
        'Bhagoria, a festival held in the week before Holi in Jhabua and Alirajpur, fills village markets with music, dance and colour.',
        'Gods such as Baba Pithora are honoured with rituals, songs and paintings, and the community priest, the badwa, guides many of these ceremonies.']},
      {title:'Art, craft and work',text:[
        'Pithora painting, made by the Rathwa and Bhilala sub-groups, is painted on the inner walls of a house to give thanks or make a wish. Horses, the sun, the moon, animals and people fill the wall in a fixed order.',
        'Bhil painting uses thousands of coloured dots to fill figures of animals, trees and gods. Most Bhil families farm, keep animals and collect forest produce.']},
      {title:'How the tradition has changed',text:[
        'Bhuri Bai, a Bhil artist from Jhabua, became one of the first in the community to paint on paper and canvas at Bharat Bhavan in Bhopal, and was later honoured with the Padma Shri.',
        'Today Bhil and Pithora art is painted on canvas, plates and home pieces, so the old wall paintings reach homes far from the villages.']},
    ]},
};
