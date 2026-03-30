import sqlite3
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "trackit.db")

VILLAGES_DATA = [{"id":1,"name_en":"Adilabad","name_te":"ఆదిలాబాద్","lat":19.6726,"lng":78.5359},{"id":2,"name_en":"Nirmal","name_te":"నిర్మల్","lat":19.0964,"lng":78.3446},{"id":3,"name_en":"Mancherial","name_te":"మంచిర్యాల","lat":18.8756,"lng":79.4617},{"id":4,"name_en":"Karimnagar","name_te":"కరీంనగర్","lat":18.4386,"lng":79.1288},{"id":5,"name_en":"Jagitial","name_te":"జగిత్యాల","lat":18.7957,"lng":78.9123},{"id":6,"name_en":"Peddapalli","name_te":"పెద్దపల్లి","lat":18.6161,"lng":79.3742},{"id":7,"name_en":"Warangal","name_te":"వరంగల్","lat":17.9689,"lng":79.5941},{"id":8,"name_en":"Hanamkonda","name_te":"హన్మకొండ","lat":18.0070,"lng":79.5580},{"id":9,"name_en":"Mahabubabad","name_te":"మహబూబాబాద్","lat":17.5970,"lng":80.0020},{"id":10,"name_en":"Khammam","name_te":"ఖమ్మం","lat":17.2473,"lng":80.1514},{"id":11,"name_en":"Nalgonda","name_te":"నల్గొండ","lat":17.0575,"lng":79.2671},{"id":12,"name_en":"Suryapet","name_te":"సూర్యాపేట","lat":17.1405,"lng":79.6200},{"id":13,"name_en":"Yadadri","name_te":"యాదాద్రి","lat":17.5853,"lng":78.9436},{"id":14,"name_en":"Medak","name_te":"మెదక్","lat":18.0455,"lng":78.2600},{"id":15,"name_en":"Siddipet","name_te":"సిద్ధిపేట","lat":18.1010,"lng":78.8520},{"id":16,"name_en":"Sangareddy","name_te":"సంగారెడ్డి","lat":17.6244,"lng":78.0860},{"id":17,"name_en":"Vikarabad","name_te":"వికారాబాద్","lat":17.3380,"lng":77.9040},{"id":18,"name_en":"Mahabubnagar","name_te":"మహబూబ్నగర్","lat":16.7375,"lng":77.9960},{"id":19,"name_en":"Nagarkurnool","name_te":"నాగర్కర్నూల్","lat":16.4821,"lng":78.3247},{"id":20,"name_en":"Wanaparthy","name_te":"వనపర్తి","lat":16.3670,"lng":78.0680},{"id":21,"name_en":"Jogulamba","name_te":"జోగులాంబ","lat":16.2340,"lng":77.8050},{"id":22,"name_en":"Gadwal","name_te":"గద్వాల్","lat":16.2331,"lng":77.8030},{"id":23,"name_en":"Narayanpet","name_te":"నారాయణపేట","lat":16.7450,"lng":77.4950},{"id":24,"name_en":"Kamareddy","name_te":"కామారెడ్డి","lat":18.3200,"lng":78.3400},{"id":25,"name_en":"Nizamabad","name_te":"నిజామాబాద్","lat":18.6725,"lng":78.0941},{"id":26,"name_en":"Bodhan","name_te":"బోధన్","lat":18.6620,"lng":77.8970},{"id":27,"name_en":"Armur","name_te":"ఆర్మూర్","lat":18.7890,"lng":78.2900},{"id":28,"name_en":"Bhongir","name_te":"భువనగిరి","lat":17.5150,"lng":78.8850},{"id":29,"name_en":"Jangaon","name_te":"జనగాం","lat":17.7260,"lng":79.1510},{"id":30,"name_en":"Mulugu","name_te":"ములుగు","lat":18.1910,"lng":79.9430},{"id":31,"name_en":"Bhadradri","name_te":"భద్రాద్రి","lat":17.6680,"lng":80.8880},{"id":32,"name_en":"Kothagudem","name_te":"కొత్తగూడెం","lat":17.5510,"lng":80.6180},{"id":33,"name_en":"Asifabad","name_te":"ఆసిఫాబాద్","lat":19.3580,"lng":79.2820},{"id":34,"name_en":"Sirpur","name_te":"సిర్పూర్","lat":19.4800,"lng":79.5800},{"id":35,"name_en":"Luxettipet","name_te":"లక్సెట్టిపేట","lat":18.8700,"lng":79.2100},{"id":36,"name_en":"Bellampalli","name_te":"బెల్లంపల్లి","lat":19.0600,"lng":79.4900},{"id":37,"name_en":"Chennur","name_te":"చెన్నూర్","lat":18.8600,"lng":79.3300},{"id":38,"name_en":"Parkal","name_te":"పరకాల","lat":18.2000,"lng":79.7000},{"id":39,"name_en":"Narsampet","name_te":"నర్సంపేట","lat":17.9300,"lng":79.9000},{"id":40,"name_en":"Dornakal","name_te":"డోర్నకల్","lat":17.4400,"lng":80.1500},{"id":41,"name_en":"Kodad","name_te":"కోదాడ","lat":16.9980,"lng":79.9700},{"id":42,"name_en":"Huzurnagar","name_te":"హుజూర్నగర్","lat":17.0600,"lng":79.8800},{"id":43,"name_en":"Miryalaguda","name_te":"మిర్యాలగూడ","lat":16.8700,"lng":79.5600},{"id":44,"name_en":"Devarakonda","name_te":"దేవరకొండ","lat":16.6900,"lng":78.9200},{"id":45,"name_en":"Kalwakurthy","name_te":"కల్వకుర్తి","lat":16.5200,"lng":78.5100},{"id":46,"name_en":"Achampet","name_te":"ఆచంపేట","lat":16.4000,"lng":78.6500},{"id":47,"name_en":"Shadnagar","name_te":"షాద్నగర్","lat":17.0700,"lng":78.2000},{"id":48,"name_en":"Chevella","name_te":"చెవెల్ల","lat":17.3200,"lng":78.1300},{"id":49,"name_en":"Tandur","name_te":"తాండూర్","lat":17.2500,"lng":77.5800},{"id":50,"name_en":"Parigi","name_te":"పరిగి","lat":17.1800,"lng":77.6200}]

def initialize_database():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute('DROP TABLE IF EXISTS villages')
    cursor.execute('''
        CREATE TABLE villages (
            id INTEGER PRIMARY KEY,
            name_en TEXT NOT NULL,
            name_te TEXT NOT NULL,
            lat REAL NOT NULL,
            lon REAL NOT NULL
        )
    ''')
    
    for v in VILLAGES_DATA:
        cursor.execute('''
            INSERT INTO villages (id, name_en, name_te, lat, lon)
            VALUES (?, ?, ?, ?, ?)
        ''', (v['id'], v['name_en'], v['name_te'], v['lat'], v['lng']))
        
    conn.commit()
    print(f"Inserted {len(VILLAGES_DATA)} bilingual villages into database.")
    conn.close()

if __name__ == "__main__":
    initialize_database()
