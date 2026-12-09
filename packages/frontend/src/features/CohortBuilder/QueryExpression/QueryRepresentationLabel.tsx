import React, { useContext, useEffect, useState } from 'react';
import { QueryExpressionContext } from './QueryExpressionContext';

interface QueryRepresentationLabelProps {
  readonly value: string | number;
  readonly field: string;
}

const QueryRepresentationLabel = ({
  value,
  field,
}: QueryRepresentationLabelProps) => {
  const [formattedValue, setFormattedValue] = useState('...');
  const { useFormatFilters } = useContext(QueryExpressionContext);
  const formatFilter = useFormatFilters();

  useEffect(() => {
    let cancelled = false;
    void formatFilter(value.toLocaleString(), field).then((v: string) => {
      if (!cancelled) setFormattedValue(v);
    });
    return () => {
      cancelled = true;
    };
    // formatFilter is a new function every render; only value/field should re-run this
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [value, field]);

  return <React.Fragment>{formattedValue}</React.Fragment>;
};

export default QueryRepresentationLabel;
