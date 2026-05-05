import { useState, useEffect } from 'react';
import { UBER_CONFIG } from '../config/maps';

export function useRouteInfo(origin, destination) {
  const [routeData, setRouteData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!origin || !destination || !window.google) return;

    setLoading(true);
    setError(null);

    const service = new window.google.maps.DirectionsService();

    service.route(
      {
        origin,
        destination,
        travelMode: window.google.maps.TravelMode.DRIVING,
        drivingOptions: {
          departureTime: new Date(),
          trafficModel: window.google.maps.TrafficModel.BEST_GUESS,
        },
        unitSystem: window.google.maps.UnitSystem.METRIC,
      },
      (result, status) => {
        if (status === 'OK') {
          const leg = result.routes[0].legs[0];
          const distKm = leg.distance.value / 1000;
          const durMin = Math.ceil((leg.duration_in_traffic?.value || leg.duration.value) / 60);

          // Cálculo estimado do Uber
          const { tarifaBase, porKm, porMinuto, taxaServico } = UBER_CONFIG;
          const subtotal = tarifaBase + distKm * porKm + durMin * porMinuto;
          const uberMin = Math.round(subtotal * (1 + taxaServico));
          const uberMax = Math.round(subtotal * 1.35 * (1 + taxaServico)); // surge máx ~35%

          setRouteData({
            distancia: leg.distance.text,
            duracao: leg.duration_in_traffic?.text || leg.duration.text,
            duracaoSemTrafico: leg.duration.text,
            uberMin,
            uberMax,
            polyline: result.routes[0].overview_polyline,
            steps: leg.steps,
          });
        } else {
          setError('Não foi possível calcular a rota.');
        }
        setLoading(false);
      }
    );
  }, [origin, destination]);

  return { routeData, loading, error };
}
