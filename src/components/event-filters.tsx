'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Search } from 'lucide-react';
import { MultiSelectCombobox } from '@/components/ui/multi-select-combobox';
import { Combobox } from '@/components/ui/combobox';

const sortOptions = [
    { value: 'recent', label: 'Recently Added' },
    { value: 'date', label: 'Event Date' },
];

export type FilterState = {
    tags: string[];
    category: string;
    state: string;
    district: string;
    searchText: string;
}
type EventFiltersProps = {
    onFilter?: (filters: FilterState) => void;
    onSortChange?: (sortOption: string) => void;
}


export default function EventFilters({ onFilter, onSortChange }: EventFiltersProps) {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [category, setCategory] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [searchText, setSearchText] = useState('');
  const [selectedSort, setSelectedSort] = useState('recent');

  const handleSearch = () => {
    onFilter?.({
        tags: selectedTags,
        category: category,
        state: state,
        district: district,
        searchText: searchText,
    });
  }

  const handleSortChange = (value: string) => {
      setSelectedSort(value);
      if (onSortChange) {
        onSortChange(value);
      }
  }

  return (
    <Card className="mb-8">
      <CardContent className="p-4 md:p-6">
        <div className="grid grid-cols-1 gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="grid w-full items-center gap-1.5">
                    <Label htmlFor="search-tags">Keywords</Label>
                    <MultiSelectCombobox 
                        items={[]} // No predefined items for free text
                        placeholder="e.g., music, festival"
                        searchPlaceholder="Add keywords..."
                        noResultsText="Press Enter to add."
                        selectedValues={selectedTags}
                        onSelectedValuesChange={setSelectedTags}
                        allowFreeText
                    />
                </div>
                 <div className="grid w-full items-center gap-1.5">
                    <Label htmlFor="search-category">Category</Label>
                    <Input id="search-category" placeholder="e.g., Tech, Art" value={category} onChange={e => setCategory(e.target.value)} />
                </div>
                <div className="grid w-full items-center gap-1.5">
                    <Label>Sort by</Label>
                     <Combobox 
                        items={sortOptions} 
                        placeholder="Sort by..."
                        searchPlaceholder="Search sort options..."
                        noResultsText="No options found."
                        value={selectedSort}
                        onValueChange={handleSortChange}
                    />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div className="grid w-full items-center gap-1.5">
                    <Label htmlFor="search-state">State</Label>
                    <Input id="search-state" placeholder="e.g., Maharashtra" value={state} onChange={e => setState(e.target.value)} />
                </div>
                 <div className="grid w-full items-center gap-1.5">
                    <Label htmlFor="search-district">District / City</Label>
                    <Input id="search-district" placeholder="e.g., Pune" value={district} onChange={e => setDistrict(e.target.value)} />
                </div>
                 <div className="grid w-full items-center gap-1.5">
                    <Label htmlFor="search-location">Specific Location / Pincode</Label>
                    <Input id="search-location" placeholder="e.g., Koregaon Park or 411001" value={searchText} onChange={e => setSearchText(e.target.value)} />
                </div>
            </div>
            <Button className="w-full sm:w-auto" onClick={handleSearch}>
                <Search className="mr-2 h-5 w-5" />
                Find Events
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}
