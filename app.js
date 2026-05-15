const API_KEY = '"';
const API_URL = 'https://api.novaposhta.ua/v2.0/json/';

const cityInput = document.getElementById('cityInput');
const searchCityBtn = document.getElementById('searchCityBtn');
const cityResults = document.getElementById('cityResults');

const streetSection = document.getElementById('streetSection');
const streetInput = document.getElementById('streetInput');
const searchStreetBtn = document.getElementById('searchStreetBtn');
const streetResults = document.getElementById('streetResults');

let currentCityName = '';
let currentAreaName = '';

searchCityBtn.addEventListener('click', async () => 
{
    const cityName = cityInput.value.trim();
    if (!cityName) return alert('Будь ласка, введіть назву населеного пункту');

    cityResults.innerHTML = '<p>Шукаємо інформацію...</p>';
    streetSection.classList.add('hidden');

    const requestBody = 
    {
        apiKey: API_KEY,
        modelName: "Address",
        calledMethod: "getSettlements", 
        methodProperties: {
            FindByString: cityName,
            Limit: "1"
        }
    };

    try 
    {
        const response = await fetch(API_URL, 
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        const data = await response.json();

        if (data.success && data.data.length > 0) 
        {
            const settlement = data.data[0];
            
            currentCityName = settlement.Description;
            currentAreaName = settlement.AreaDescription;

            cityResults.innerHTML = `
                <div class="info-card">
                    <p>Місто: <span>${settlement.Description}</span></p>
                    <p>Тип: <span>${settlement.SettlementTypeDescription}</span></p>
                    <p>Область: <span>${settlement.AreaDescription}</span></p>
                    <p>Район: <span>${settlement.RegionsDescription || 'Не вказано'}</span></p>
                    <p>Індекс: <span>${settlement.Index1 || 'Не вказано'}</span></p>
                    <p>Координати: <span>Шир: ${settlement.Latitude}, Довг: ${settlement.Longitude}</span></p>
                </div>
            `;
            
            streetSection.classList.remove('hidden');
            streetResults.innerHTML = '';
            streetInput.value = '';
        } else 
            {
            cityResults.innerHTML = `<p>Населений пункт не знайдено.</p>`;
        }
    } catch (error) 
        {
        cityResults.innerHTML = '<p>Помилка з\'єднання з сервером.</p>';
    }
});

searchStreetBtn.addEventListener('click', async () => 
{
    const query = streetInput.value.trim(); 
    streetResults.innerHTML = '<p>Завантажуємо список вулиць...</p>';

    try 
    {
        const refResponse = await fetch(API_URL, 
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                apiKey: API_KEY,
                modelName: "Address",
                calledMethod: "getCities",
                methodProperties: { FindByString: currentCityName, Limit: "20" }
            })
        });
        const refData = await refResponse.json();

        if (!refData.success || refData.data.length === 0) 
        {
            throw new Error("Не вдалося ідентифікувати місто для пошуку вулиць.");
        }

        const match = refData.data.find(c => c.Description === currentCityName && c.AreaDescription === currentAreaName) || refData.data[0];
        const properCityRef = match.Ref;

        const streetProps = 
        {
            CityRef: properCityRef,
            Limit: "99999"
        };
        if (query) 
        {
            streetProps.FindByString = query; 
        }

        const streetResponse = await fetch(API_URL, 
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                apiKey: API_KEY,
                modelName: "Address",
                calledMethod: "getStreet",
                methodProperties: streetProps
            })
        });
        const strData = await streetResponse.json();

        if (strData.success && strData.data.length > 0) 
        {
            displayStreets(strData.data);
        } else 
            {
            streetResults.innerHTML = '<p>Вулиць не знайдено.</p>';
        }

    } catch (error) 
    {
        console.error('Помилка:', error);
        streetResults.innerHTML = '<p>Сталася помилка при завантаженні вулиць.</p>';
    }
});

function displayStreets(streetsArray) 
{
    streetResults.innerHTML = ''; 
    const ul = document.createElement('ul');
    ul.className = 'list';
    
    streetsArray.forEach(street => 
    {
        const li = document.createElement('li');
        li.className = 'list-item';
        li.textContent = `${street.StreetsType || ''} ${street.Description}`; 
        ul.appendChild(li);
    });
    
    streetResults.appendChild(ul);
}