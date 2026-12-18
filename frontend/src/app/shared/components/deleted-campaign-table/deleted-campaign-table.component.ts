
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormSummary } from '../../../core/models';

@Component({
  selector: 'app-deleted-campaign-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './deleted-campaign-table.component.html',
  styleUrls: ['./deleted-campaign-table.component.css']
})
export class DeletedCampaignTableComponent {

  @Input() campaigns: FormSummary[] = [];

  @Input() restoringFormId: string | number | null = null;

  @Input() loadingDeletedDetails = false;

  @Input() loadingVersionHistory = false;

  @Output() viewDetails = new EventEmitter<FormSummary>();

  @Output() viewVersionHistory = new EventEmitter<FormSummary>();

  @Output() restore = new EventEmitter<FormSummary>();

}
