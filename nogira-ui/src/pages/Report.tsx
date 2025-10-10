import { useParams } from 'react-router-dom';

export default function Report() {
  const { id } = useParams();
  return <div>Report for workspace {id}</div>;
}


