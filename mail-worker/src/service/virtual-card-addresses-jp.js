// Public library address samples. Only postal fields are exposed by the demo API.
const source = "https://www.ndl.go.jp/library/isil";

export const japanAddressSamples = [
    {
        area: "hokkaido", organization: "北海道立図書館", line1: "文京台東町41",
        locality: "江別市", region: "北海道", postalCode: "069-0834", source,
    },
    {
        area: "hokkaido", organization: "札幌市中央図書館", line1: "南22条西13丁目1-1",
        locality: "札幌市中央区", region: "北海道", postalCode: "064-8516", source,
    },
    {
        area: "aomori", organization: "青森県立図書館", line1: "荒川字藤戸119-7",
        locality: "青森市", region: "青森県", postalCode: "030-0184", source,
    },
    {
        area: "aomori", organization: "七戸中央図書館", line1: "寺裏22",
        locality: "上北郡七戸町", region: "青森県", postalCode: "039-2524", source,
    },
    {
        area: "iwate", organization: "岩手県立図書館", line1: "盛岡駅西通1-7-1",
        locality: "盛岡市", region: "岩手県", postalCode: "020-0045", source,
    },
    {
        area: "iwate", organization: "北上市立中央図書館", line1: "本石町2丁目5-35",
        locality: "北上市", region: "岩手県", postalCode: "024-0093", source,
    },
    {
        area: "miyagi", organization: "山元町中央公民館図書室", line1: "浅生原字日向12-1",
        locality: "亘理郡山元町", region: "宮城県", postalCode: "989-2203", source,
    },
    {
        area: "miyagi", organization: "七ヶ浜町中央公民館図書コーナー", line1: "吉田浜字野山5-9",
        locality: "宮城郡七ヶ浜町", region: "宮城県", postalCode: "985-0802", source,
    },
    {
        area: "akita", organization: "秋田県立図書館", line1: "山王新町14-31",
        locality: "秋田市", region: "秋田県", postalCode: "010-0952", source,
    },
    {
        area: "akita", organization: "秋田県立図書館あきた文学資料館", line1: "中通6丁目6-10",
        locality: "秋田市", region: "秋田県", postalCode: "010-0001", source,
    },
    {
        area: "yamagata", organization: "山形県立図書館", line1: "緑町1丁目2-36",
        locality: "山形市", region: "山形県", postalCode: "990-0041", source,
    },
    {
        area: "yamagata", organization: "山形市立図書館中央分館", line1: "七日町1丁目2-39",
        locality: "山形市", region: "山形県", postalCode: "990-0042", source,
    },
    {
        area: "fukushima", organization: "福島県立図書館", line1: "森合字西養山1番地",
        locality: "福島市", region: "福島県", postalCode: "960-8003", source,
    },
    {
        area: "fukushima", organization: "郡山市中央図書館", line1: "麓山1丁目5-25",
        locality: "郡山市", region: "福島県", postalCode: "963-8876", source,
    },
    {
        area: "ibaraki", organization: "茨城県立図書館", line1: "三の丸1丁目5-38",
        locality: "水戸市", region: "茨城県", postalCode: "310-0011", source,
    },
    {
        area: "ibaraki", organization: "水戸市立中央図書館", line1: "大町3丁目3-20",
        locality: "水戸市", region: "茨城県", postalCode: "310-0062", source,
    },
    {
        area: "tochigi", organization: "栃木県立図書館", line1: "塙田1丁目3-23",
        locality: "宇都宮市", region: "栃木県", postalCode: "320-0027", source,
    },
    {
        area: "tochigi", organization: "宇都宮市立中央図書館", line1: "明保野町7-57",
        locality: "宇都宮市", region: "栃木県", postalCode: "320-0845", source,
    },
    {
        area: "gunma", organization: "群馬県立図書館", line1: "日吉町1丁目9-1",
        locality: "前橋市", region: "群馬県", postalCode: "371-0017", source,
    },
    {
        area: "gunma", organization: "高崎市立中央図書館", line1: "高松町5番地28",
        locality: "高崎市", region: "群馬県", postalCode: "370-0829", source,
    },
    {
        area: "saitama", organization: "埼玉県立熊谷図書館", line1: "箱田5丁目6-1",
        locality: "熊谷市", region: "埼玉県", postalCode: "360-0014", source,
    },
    {
        area: "saitama", organization: "埼玉県立久喜図書館", line1: "下早見85-5",
        locality: "久喜市", region: "埼玉県", postalCode: "346-8506", source,
    },
    {
        area: "chiba", organization: "千葉県立中央図書館", line1: "市場町11-1",
        locality: "千葉市中央区", region: "千葉県", postalCode: "260-8660", source,
    },
    {
        area: "chiba", organization: "千葉県立西部図書館", line1: "千駄堀657-7",
        locality: "松戸市", region: "千葉県", postalCode: "270-2252", source,
    },
    {
        area: "tokyo", organization: "東京都立中央図書館", line1: "南麻布5丁目7-13",
        locality: "港区", region: "東京都", postalCode: "106-8575", source,
    },
    {
        area: "tokyo", organization: "東京都立多摩図書館", line1: "泉町2丁目2番26号",
        locality: "国分寺市", region: "東京都", postalCode: "185-8520", source,
    },
    {
        area: "kanagawa", organization: "神奈川県立図書館", line1: "紅葉ケ丘9-2",
        locality: "横浜市西区", region: "神奈川県", postalCode: "220-8585", source,
    },
    {
        area: "kanagawa", organization: "神奈川県立川崎図書館", line1: "坂戸3-2-1",
        locality: "川崎市高津区", region: "神奈川県", postalCode: "213-0012", source,
    },
    {
        area: "niigata", organization: "新潟県立図書館", line1: "女池南3丁目1-2",
        locality: "新潟市中央区", region: "新潟県", postalCode: "950-8602", source,
    },
    {
        area: "niigata", organization: "新潟市立中央図書館", line1: "明石2-1-10",
        locality: "新潟市中央区", region: "新潟県", postalCode: "950-0084", source,
    },
    {
        area: "toyama", organization: "富山県立図書館", line1: "茶屋町206-3",
        locality: "富山市", region: "富山県", postalCode: "930-0115", source,
    },
    {
        area: "toyama", organization: "高岡市立中央図書館", line1: "末広町1-7",
        locality: "高岡市", region: "富山県", postalCode: "933-0023", source,
    },
    {
        area: "ishikawa", organization: "石川県立図書館", line1: "小立野2丁目43番1号",
        locality: "金沢市", region: "石川県", postalCode: "920-0942", source,
    },
    {
        area: "ishikawa", organization: "加賀市立中央図書館", line1: "大聖寺地方町1-10-4",
        locality: "加賀市", region: "石川県", postalCode: "922-0861", source,
    },
    {
        area: "fukui", organization: "福井県立図書館", line1: "下馬町51-11",
        locality: "福井市", region: "福井県", postalCode: "918-8113", source,
    },
    {
        area: "fukui", organization: "福井県立若狭図書学習センター", line1: "南川町6-11",
        locality: "小浜市", region: "福井県", postalCode: "917-0075", source,
    },
    {
        area: "yamanashi", organization: "山梨県立図書館", line1: "北口二丁目8-1",
        locality: "甲府市", region: "山梨県", postalCode: "400-0024", source,
    },
    {
        area: "yamanashi", organization: "南アルプス市立中央図書館", line1: "小笠原1060-1",
        locality: "南アルプス市", region: "山梨県", postalCode: "400-0306", source,
    },
    {
        area: "nagano", organization: "松本市中央図書館", line1: "蟻ケ崎2丁目4-40",
        locality: "松本市", region: "長野県", postalCode: "390-0861", source,
    },
    {
        area: "nagano", organization: "飯田市立中央図書館", line1: "追手町2丁目677-3",
        locality: "飯田市", region: "長野県", postalCode: "395-0034", source,
    },
    {
        area: "gifu", organization: "恵那市中央図書館", line1: "長島町中野二丁目2番地5",
        locality: "恵那市", region: "岐阜県", postalCode: "509-7205", source,
    },
    {
        area: "gifu", organization: "美濃加茂市中央図書館", line1: "太田町1921-1",
        locality: "美濃加茂市", region: "岐阜県", postalCode: "505-0041", source,
    },
    {
        area: "shizuoka", organization: "静岡県立中央図書館", line1: "谷田53-1",
        locality: "静岡市駿河区", region: "静岡県", postalCode: "422-8002", source,
    },
    {
        area: "shizuoka", organization: "静岡市立中央図書館", line1: "大岩本町29-1",
        locality: "静岡市葵区", region: "静岡県", postalCode: "420-0884", source,
    },
    {
        area: "aichi", organization: "名古屋市鶴舞中央図書館", line1: "鶴舞1丁目1-155",
        locality: "名古屋市昭和区", region: "愛知県", postalCode: "466-0064", source,
    },
    {
        area: "aichi", organization: "豊橋市中央図書館", line1: "羽根井町48",
        locality: "豊橋市", region: "愛知県", postalCode: "441-8025", source,
    },
    {
        area: "mie", organization: "三重県立図書館", line1: "一身田上津部田1234",
        locality: "津市", region: "三重県", postalCode: "514-0061", source,
    },
    {
        area: "mie", organization: "桑名市立中央図書館", line1: "中央町3丁目79",
        locality: "桑名市", region: "三重県", postalCode: "511-0068", source,
    },
    {
        area: "shiga", organization: "滋賀県立図書館", line1: "瀬田南大萱町1740-1",
        locality: "大津市", region: "滋賀県", postalCode: "520-2122", source,
    },
    {
        area: "shiga", organization: "甲賀市土山中央公民館図書室", line1: "土山町南土山甲406",
        locality: "甲賀市", region: "滋賀県", postalCode: "528-0212", source,
    },
    {
        area: "kyoto", organization: "京都府立京都学・歴彩館", line1: "下鴨半木町１－２９",
        locality: "京都市左京区", region: "京都府", postalCode: "606-0823", source,
    },
    {
        area: "kyoto", organization: "京都市中央図書館", line1: "聚楽廻松下町9-2",
        locality: "京都市中京区", region: "京都府", postalCode: "604-8401", source,
    },
    {
        area: "osaka", organization: "大阪府立中央図書館", line1: "荒本北1丁目2-1",
        locality: "東大阪市", region: "大阪府", postalCode: "577-0011", source,
    },
    {
        area: "osaka", organization: "大阪府立中之島図書館", line1: "中之島1丁目2-10",
        locality: "大阪市北区", region: "大阪府", postalCode: "530-0005", source,
    },
    {
        area: "hyogo", organization: "兵庫県立図書館", line1: "明石公園1-27",
        locality: "明石市", region: "兵庫県", postalCode: "673-8533", source,
    },
    {
        area: "hyogo", organization: "神戸市立中央図書館", line1: "楠町7丁目2-1",
        locality: "神戸市中央区", region: "兵庫県", postalCode: "650-0017", source,
    },
    {
        area: "nara", organization: "奈良県立図書情報館", line1: "大安寺西1丁目1000",
        locality: "奈良市", region: "奈良県", postalCode: "630-8135", source,
    },
    {
        area: "nara", organization: "奈良市立中央図書館", line1: "東寺林町38 ならまちセンター内",
        locality: "奈良市", region: "奈良県", postalCode: "630-8362", source,
    },
    {
        area: "wakayama", organization: "和歌山県立図書館", line1: "西高松1丁目7-38",
        locality: "和歌山市", region: "和歌山県", postalCode: "641-0051", source,
    },
    {
        area: "wakayama", organization: "和歌山県立紀南図書館", line1: "新庄町3353-9",
        locality: "田辺市", region: "和歌山県", postalCode: "646-0011", source,
    },
    {
        area: "tottori", organization: "鳥取県立図書館", line1: "尚徳町101",
        locality: "鳥取市", region: "鳥取県", postalCode: "680-0017", source,
    },
    {
        area: "tottori", organization: "鳥取市立中央図書館", line1: "富安2丁目138-4",
        locality: "鳥取市", region: "鳥取県", postalCode: "680-0845", source,
    },
    {
        area: "shimane", organization: "島根県立図書館", line1: "内中原町52",
        locality: "松江市", region: "島根県", postalCode: "690-0873", source,
    },
    {
        area: "shimane", organization: "松江市立中央図書館", line1: "西津田6丁目5-44",
        locality: "松江市", region: "島根県", postalCode: "690-0017", source,
    },
    {
        area: "okayama", organization: "岡山県立図書館", line1: "丸の内2丁目6-30",
        locality: "岡山市北区", region: "岡山県", postalCode: "700-0823", source,
    },
    {
        area: "okayama", organization: "岡山市立中央図書館", line1: "二日市町56",
        locality: "岡山市北区", region: "岡山県", postalCode: "700-0843", source,
    },
    {
        area: "hiroshima", organization: "広島県立図書館", line1: "千田町3丁目7-47",
        locality: "広島市中区", region: "広島県", postalCode: "730-0052", source,
    },
    {
        area: "hiroshima", organization: "広島市立中央図書館", line1: "基町3-1",
        locality: "広島市中区", region: "広島県", postalCode: "730-0011", source,
    },
    {
        area: "yamaguchi", organization: "山口県立山口図書館", line1: "後河原150-1",
        locality: "山口市", region: "山口県", postalCode: "753-0083", source,
    },
    {
        area: "yamaguchi", organization: "下関市立中央図書館", line1: "細江町3丁目1-1 下関市生涯学習プラザ内",
        locality: "下関市", region: "山口県", postalCode: "750-0016", source,
    },
    {
        area: "tokushima", organization: "三好市中央図書館", line1: "池田町サラダ1836-1",
        locality: "三好市", region: "徳島県", postalCode: "778-0003", source,
    },
    {
        area: "tokushima", organization: "自動車文庫の運営に関する業務等を行うための図書館の施設（徳島市中央公民館内徳島市立図書館移動図書館）", line1: "徳島町城内2-1",
        locality: "徳島市", region: "徳島県", postalCode: "770-0851", source,
    },
    {
        area: "kagawa", organization: "香川県立図書館", line1: "林町2217-19",
        locality: "高松市", region: "香川県", postalCode: "761-0393", source,
    },
    {
        area: "kagawa", organization: "高松市中央図書館", line1: "昭和町1丁目2-20",
        locality: "高松市", region: "香川県", postalCode: "760-0014", source,
    },
    {
        area: "ehime", organization: "松山市立中央図書館", line1: "湊町7丁目5",
        locality: "松山市", region: "愛媛県", postalCode: "790-0012", source,
    },
    {
        area: "ehime", organization: "今治市立中央図書館", line1: "常盤町5丁目203-2",
        locality: "今治市", region: "愛媛県", postalCode: "794-0015", source,
    },
    {
        area: "kochi", organization: "高知県立図書館", line1: "追手筋2-1-1",
        locality: "高知市", region: "高知県", postalCode: "780-0842", source,
    },
    {
        area: "kochi", organization: "香南市夜須中央公民館図書室", line1: "夜須町坪井219番地",
        locality: "香南市", region: "高知県", postalCode: "781-5601", source,
    },
    {
        area: "fukuoka", organization: "福岡県立図書館", line1: "箱崎1丁目41-12",
        locality: "福岡市東区", region: "福岡県", postalCode: "812-8651", source,
    },
    {
        area: "fukuoka", organization: "北九州市立中央図書館", line1: "城内4-1",
        locality: "北九州市小倉北区", region: "福岡県", postalCode: "803-0813", source,
    },
    {
        area: "saga", organization: "佐賀県立図書館", line1: "城内2丁目1-41",
        locality: "佐賀市", region: "佐賀県", postalCode: "840-0041", source,
    },
    {
        area: "saga", organization: "吉野ヶ里町中央公民館図書室", line1: "吉田307",
        locality: "神埼郡吉野ヶ里町", region: "佐賀県", postalCode: "842-0031", source,
    },
    {
        area: "nagasaki", organization: "長崎県立長崎図書館", line1: "東本町481番地",
        locality: "大村市", region: "長崎県", postalCode: "856-0831", source,
    },
    {
        area: "nagasaki", organization: "新上五島町立中央図書館", line1: "有川郷733",
        locality: "南松浦郡新上五島町", region: "長崎県", postalCode: "857-4211", source,
    },
    {
        area: "kumamoto", organization: "熊本県立図書館", line1: "出水2丁目5-1",
        locality: "熊本市中央区", region: "熊本県", postalCode: "862-8612", source,
    },
    {
        area: "kumamoto", organization: "上天草市立中央図書館", line1: "松島町合津4276-44",
        locality: "上天草市", region: "熊本県", postalCode: "861-6102", source,
    },
    {
        area: "oita", organization: "大分県立図書館", line1: "王子西町14番1号",
        locality: "大分市", region: "大分県", postalCode: "870-0008", source,
    },
    {
        area: "oita", organization: "臼杵市中央公民館図書室", line1: "大字臼杵2-107番562",
        locality: "臼杵市", region: "大分県", postalCode: "875-0041", source,
    },
    {
        area: "miyazaki", organization: "宮崎県立図書館", line1: "船塚3丁目210-1",
        locality: "宮崎市", region: "宮崎県", postalCode: "880-0031", source,
    },
    {
        area: "miyazaki", organization: "宮崎市中央公民館図書室", line1: "宮崎駅東1丁目2番地7",
        locality: "宮崎市", region: "宮崎県", postalCode: "880-0879", source,
    },
    {
        area: "kagoshima", organization: "鹿児島県立図書館", line1: "城山町7-1",
        locality: "鹿児島市", region: "鹿児島県", postalCode: "892-0853", source,
    },
    {
        area: "kagoshima", organization: "鹿児島県立奄美図書館", line1: "名瀬古田町1-1",
        locality: "奄美市", region: "鹿児島県", postalCode: "894-0016", source,
    },
    {
        area: "okinawa", organization: "沖縄県立図書館", line1: "泉崎1-20-1",
        locality: "那覇市", region: "沖縄県", postalCode: "902-0064", source,
    },
    {
        area: "okinawa", organization: "那覇市立中央図書館", line1: "寄宮1丁目2-15",
        locality: "那覇市", region: "沖縄県", postalCode: "902-0064", source,
    },
];
