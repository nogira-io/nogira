import { useParams } from 'react-router-dom';

export default function Settings() {
  const { id } = useParams();
  return <div>Settings for workspace {id}</div>;
}


